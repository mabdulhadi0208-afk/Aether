/* Aether scenes: 22 original shader wallpapers. Every one reads the cursor (mouse.xy, mouse.z = how active) and clicks (pulse). */
(function () {
  'use strict';
  const A = window.Aether, S = A.SHADERS;
  const C = 'void main(){vec2 p=(uv-.5)*vec2(AR(),1.),m=(mouse.xy-.5)*vec2(AR(),1.);float t=time*speed,mz=mouse.z;vec3 col=vec3(0.);\n';
  const END = '\ncol+=(h21(uv*res+fract(time)*91.)-.5)*ng;gl_FragColor=vec4(max(col,0.),1.);}';
  const STARS = 'float stars(vec2 q,float d){vec2 i=floor(q),f=fract(q)-.5;float r=h21(i);vec2 o=(vec2(h21(i+1.3),h21(i+7.1))-.5)*.7;return step(1.-d,r)*exp(-dot(f-o,f-o)*(90.+260.*h21(i+3.)))*(.6+.4*sin(time*1.5+r*90.));}\n';

  S.xdr = C + `float g=0.;
 for(int i=0;i<9;i++){float f=float(i)/8.;
  float w=sin(p.x*1.7+t*.21+f*2.6)*.24+sin(p.x*.9-t*.15+f*4.4)*.17+sin(p.x*3.3+t*.12+f*1.7)*.05+(f-.5)*.42;
  float near=exp(-(p.x-m.x)*(p.x-m.x)*5.);w+=(m.y-w)*near*mz*(.34+.4*pulse)+sin((p.x-m.x)*14.-t*3.)*near*pulse*.05;
  float d=p.y-w,th=.55+.45*sin(p.x*1.3+f*5.+t*.17);
  float edge=exp(-abs(d)*(d>0.?260.:70.)),tail=d<0.?exp(d*(4.5+4.*f))*smoothstep(-.9,0.,d):0.;
  vec3 c=hsv(fract(hue+.57+f*.50+p.x*.06+sin(t*.05)*.03),.88,1.);
  vec3 l=c*tail*.62*th+mix(c,vec3(1.),.45)*edge*(.75*th+.25);
  col=1.-(1.-col)*(1.-min(l*inten,1.));}
 col=pow(col,vec3(1.45))*1.18;` + END;

  S.ocean = `float wv(vec2 q,float t){float h=0.,a=.5;for(int i=0;i<5;i++){h+=a*(1.-abs(sin(q.x+n2(q*.7+t*.3)*2.+t)));q=mat2(.8,.6,-.6,.8)*q*1.75+3.1;a*=.5;t*=1.15;}return h;}
vec3 sky(vec2 q,vec2 s){vec3 c=mix(hsv(fract(.06+hue),.62,1.),hsv(fract(.68+hue),.62,.42),smoothstep(-.02,.5,q.y));c=mix(c,hsv(fract(.92+hue),.5,.95),exp(-abs(q.y-.1)*9.)*.55);float d=length(q-s);c+=vec3(1.,.75,.45)*(exp(-d*7.)*.7+smoothstep(.062,.055,d));c+=.12*smoothstep(.5,.8,fbm(vec2(q.x*2.,q.y*9.)+time*.01));return c;}\n` + C + `float hz=.06;vec2 s=vec2(m.x*.45*mz,.13);vec2 q=vec2(p.x,p.y-hz);
 if(q.y>0.)col=sky(q,s);else{float z=.22/(-q.y+.004);vec2 w=vec2(p.x*z*3.,z*3.+t*.35);
  float mzz=.22/max(-(m.y-hz)+.004,.05);vec2 mw=vec2(m.x*mzz*3.,mzz*3.+t*.35);float md=length(w-mw);float rip=sin(md*9.-t*7.)*exp(-md*1.1)*(.18*mz+pulse*.8)*step(m.y,hz);
  float e=.05,h=wv(w,t*.7),hx=wv(w+vec2(e,0.),t*.7)-h,hy=wv(w+vec2(0.,e),t*.7)-h;vec2 n=vec2(hx,hy)/e*.09+rip*.12;n*=min(1.,3./z);
  vec3 r=sky(vec2(p.x+n.x*1.2,abs(q.y)*.8+abs(n.y)*.7+.01),s);float fr=clamp(.25+.75*exp(q.y*3.5)+n.y,0.,1.);
  col=mix(hsv(fract(.56+hue),.8,.16)+h*.05,r*.85,fr);float gl=pow(max(0.,1.-abs(p.x-s.x+n.x*1.6)*2.6),10.);col+=vec3(1.,.72,.42)*gl*smoothstep(.35,.95,h+n.x*.5)*1.1*inten;}
 col*=1.-dot(p,p)*.35;` + END;

  S.lava = C + `float f=0.;vec3 c=vec3(0.);
 for(int i=0;i<10;i++){float k=float(i);float sp=.10+.07*h21(vec2(k,2.));float y=sin(t*sp*2.+k*2.4)*.56;float x=(h21(vec2(k,5.))-.5)*AR()*.95+sin(t*.13+k)*.12;float r=.07+.06*h21(vec2(k,9.));
  vec2 b=vec2(x,y);b+=(m-b)*exp(-length(m-b)*3.)*mz*.45;vec2 d=p-b;d.y*=.86;float v=r*r/(dot(d,d)+.0012);f+=v;c+=v*hsv(fract(hue+.95+y*.16+h21(vec2(k,3.))*.1),.82,1.);}
 float mv=(.010+.03*pulse)*mz/(dot(p-m,p-m)+.002);f+=mv;c+=mv*hsv(fract(hue+.1),.7,1.);c/=f;
 float b=smoothstep(.95,1.06,f);vec3 bg=mix(hsv(fract(hue+.78),.85,.10),hsv(fract(hue+.9),.8,.34),smoothstep(.5,-.6,p.y));bg+=c*smoothstep(.2,1.,f)*.32;
 float rim=smoothstep(2.6,1.,f);col=mix(bg,c*(.72+.5*(p.y+.5))+pow(smoothstep(1.7,1.,f),2.)*.20*vec3(1.,.8,.7)+smoothstep(1.5,9.,f)*.12,b)*inten;` + END;

  S.synth = STARS + C + `float hz=-.06+m.y*.05*mz;float y=p.y-hz;float px=p.x-m.x*.08*mz;
 if(y>0.){col=mix(hsv(fract(.88+hue),.8,.62),hsv(fract(.72+hue),.9,.09),smoothstep(0.,.5,y));col+=stars(p*22.,.1)*smoothstep(.1,.4,y);
  vec2 q=vec2(px,y-.2);float r=length(q);float sun=smoothstep(.232,.228,r);float cut=step(.5+.42*(q.y/.23),fract(y*17.-t*.12)*.99+.02)*step(q.y,.05);sun*=1.-cut;
  col=mix(col,mix(hsv(fract(.90+hue),.85,1.),hsv(fract(.13+hue),.75,1.),smoothstep(-.2,.2,q.y)),sun);col+=hsv(fract(.92+hue),.8,1.)*exp(-max(r-.2,0.)*7.)*.38;
  float mt=n2(vec2(px*5.+20.,1.))*.17*smoothstep(.12,.6,abs(px))+n2(vec2(px*17.,4.))*.035;if(y<mt)col=mix(hsv(fract(.76+hue),.8,.10),hsv(fract(.5+hue),.9,.9),smoothstep(.006,.0,mt-y)*.9);}
 else{float z=.16/(-y+.0015);vec2 g=vec2(px*z*5.,z*3.+t*1.1);vec2 a=abs(fract(g)-.5);vec2 w=vec2(.018*z+.012,.022*z*z*.35+.012);
  float l=max(smoothstep(.5-w.x*2.2,.5-w.x*.4,a.x),smoothstep(.5-w.y*2.2,.5-w.y*.4,a.y))*exp(-z*.12);float gl=exp(-length(p-m)*5.)*mz;
  col=hsv(fract(.75+hue),.9,.07);col+=hsv(fract(.86+hue-gl*.3),.8,1.)*l*(.75+gl*1.6+pulse)*inten;col+=hsv(fract(.90+hue),.8,1.)*exp(y*16.)*.55;}` + END;

  S.hole = STARS + C + `vec3 ro=vec3(0.,1.15+m.y*1.6*mz,-8.5),f=normalize(-ro),r=normalize(cross(vec3(0.,1.,0.),f)),u=cross(f,r);
 float ro2=.32+m.x*.35*mz;vec2 q=mat2(cos(ro2),-sin(ro2),sin(ro2),cos(ro2))*p;vec3 v=normalize(f*1.25+r*q.x+u*q.y),o=ro;vec3 h=cross(o,v);float h2=dot(h,h),dead=0.;
 for(int i=0;i<90;i++){float R=length(o);if(R<1.){dead=1.;break;}if(R>13.)break;float st=clamp(R*.11,.05,.55);vec3 n=o+v*st;v+=-1.5*h2*o/pow(R,5.)*st;
  if(o.y*n.y<0.){float k=o.y/(o.y-n.y);vec3 c=mix(o,n,k);float d=length(c.xz);if(d>1.7&&d<5.6){float a=atan(c.z,c.x);float sw=a*2.+t*2.2/pow(d,1.5)*2.;float ns=fbm(vec2(d*3.4,0.)+vec2(cos(sw),sin(sw))*1.2);float b=smoothstep(1.7,2.2,d)*smoothstep(5.6,2.6,d);float dop=1.+.65*dot(normalize(vec3(-c.z,0.,c.x)),-v);
   col+=mix(hsv(fract(.03+hue),.88,1.),vec3(1.,.93,.82),smoothstep(3.4,1.8,d))*b*(.25+ns*1.5)*dop*dop*(.62+pulse)*inten;}}o=n;}
 if(dead<.5){vec2 s=vec2(atan(v.x,v.z),asin(clamp(v.y,-1.,1.)));col+=stars(s*26.,.14)*.9+stars(s*60.,.08)*.5;col+=hsv(fract(.68+hue),.7,1.)*pow(fbm(s*2.2),3.)*.22;}
 col=1.-exp(-col*1.25);` + END;

  S.galaxy = STARS + C + `vec2 c=p-m*.12*mz;float a0=.45;c=mat2(cos(a0),-sin(a0),sin(a0),cos(a0))*c;c.y*=2.05+m.y*.8*mz;float r=length(c),a=atan(c.y,c.x);
 float tw=a*2.-log(r+.02)*5.2+t*.18;float arm=pow(.5+.5*cos(tw),2.2);vec2 rc=vec2(cos(-t*.05/(r+.15)),sin(-t*.05/(r+.15)));vec2 rq=mat2(rc.x,-rc.y,rc.y,rc.x)*c;
 float d=fbm(rq*7.),d2=fbm(rq*16.+4.);float disk=exp(-r*3.6);float g=arm*(.35+d*1.3)*disk*smoothstep(0.,.12,r);
 col=hsv(fract(.62+hue+d*.16-r*.12),.72,1.)*g*2.3*inten;col+=hsv(fract(.90+hue),.75,1.)*pow(arm*d2,3.)*disk*4.5;col-=vec3(.5,.42,.3)*pow(.5+.5*cos(tw+1.1),6.)*disk*d2*.6;col=max(col,0.);
 col+=vec3(1.,.82,.6)*(exp(-r*13.)*1.5+exp(-r*5.)*.22)*(1.+pulse*.8);col+=stars(rq*70.,.30)*disk*2.4+stars(p*30.,.10)*.8+stars(p*13.+4.,.05);
 float md=length(p-m);col+=hsv(fract(.55+hue),.5,1.)*exp(-md*9.)*mz*.16;col=1.-exp(-col*1.3);` + END;

  S.code = `float gly(vec2 f,float s){vec2 g=floor(f*vec2(5.,7.));if(g.x<.5&&h21(vec2(s,3.))<.4)return 0.;float x=min(g.x,4.-g.x);float b=step(.47,h21(vec2(x+s*7.3,g.y+s*3.1)));vec2 c=abs(fract(f*vec2(5.,7.))-.5);return b*smoothstep(.5,.34,max(c.x,c.y))*step(.08,f.x)*step(f.x,.92);}\n` + C + `
 for(int L=0;L<2;L++){float fl=float(L);float n=fl<.5?26.:46.;vec2 g=vec2(uv.x*AR(),uv.y)*n;g.x*=1.35;vec2 id=floor(g),f=fract(g);float r=h21(vec2(id.x,fl*9.));float sp=3.+7.*r;
  float hd=fract((id.y/n)+(t*sp/n)+r*7.);float tr=pow(hd,5.5);float lead=smoothstep(.965,1.,hd);
  vec2 c=(id+.5)/n;c.x/=1.35;float md=length(c-vec2(mouse.x*AR(),mouse.y));float hot=exp(-md*7.)*mz+pulse*exp(-abs(md-(1.-pulse)*1.2)*12.);
  float gl=gly(f,floor(h21(id+floor(t*(1.+3.*r)+r*9.)*.13)*60.));vec3 cc=hsv(fract(.38+hue+hot*.2),.82,1.);col+=(cc*tr*1.05+vec3(.85,1.,.92)*lead*.8+cc*hot*.9)*gl*(fl<.5?1.:.28)*inten;}
 col+=hsv(fract(.40+hue),.9,.05)*(1.-uv.y);col*=1.-dot(uv-.5,uv-.5)*.9;` + END;

  S.fireflies = C + `col=mix(hsv(fract(.46+hue),.62,.24),hsv(fract(.62+hue),.72,.07),smoothstep(-.45,.45,p.y));vec2 mo=vec2(.42*AR()*.7,.27);float md=length(p-mo);col+=vec3(.9,.95,1.)*(smoothstep(.052,.049,md)*.85+exp(-md*8.)*.2);
 for(int i=0;i<5;i++){float f=float(i);float x=p.x*(3.2+f*1.5)+f*7.7+m.x*(.1+f*.12)*mz;float id=floor(x),fx=fract(x)-.5;float r=h21(vec2(id,f));float w=(.05+.045*r)*(1.+.7*smoothstep(.0,-.5,p.y));fx+=(r-.5)*.5+sin(p.y*5.+r*9.)*.03;
  float tk=smoothstep(w,w*.72,abs(fx));float fol=smoothstep(.13+f*.03,.05,abs(p.y-.5)-.02-n2(vec2(x*2.6,p.y*9.+f))*.22);float gr=smoothstep(.01,-.01,p.y+.40-f*.012-n2(vec2(x*2.,f))*.06-n2(vec2(x*18.,f))*.03);
  float k=max(max(tk,fol*.95),gr);vec3 c=mix(hsv(fract(.46+hue),.55,.20),hsv(fract(.55+hue),.8,.015),f/4.);col=mix(col,c,k);col+=hsv(fract(.44+hue),.5,1.)*.018*fbm(vec2(p.x*2.+t*.04+f,p.y*4.));}
 for(int i=0;i<30;i++){float f=float(i);vec2 b=vec2((h21(vec2(f,1.))-.5)*AR()+sin(t*(.17+.2*h21(vec2(f,3.)))+f)*.16,(h21(vec2(f,2.))-.6)*.75+sin(t*(.23+.2*h21(vec2(f,4.)))+f*2.)*.09);vec2 d=m-b;b+=d*mz*(.55*exp(-length(d)*2.4));b+=normalize(b-m+1e-3)*pulse*.12;
  float bl=pow(.5+.5*sin(t*(1.+h21(vec2(f,5.)))+f*3.),2.);float r=length(p-b);col+=hsv(fract(.17+hue+.05*sin(f)),.62,1.)*(exp(-r*190.)*1.6+exp(-r*26.)*.26)*(.15+bl)*inten;}` + END;

  S.snow = C + `col=mix(hsv(fract(.58+hue),.28,.74),hsv(fract(.62+hue),.58,.26),smoothstep(-.15,.5,p.y));
 for(int i=0;i<4;i++){float f=float(i);float x=p.x*(1.2+f*.5)+f*5.3+m.x*(.03+f*.05)*mz;float h=.20-f*.15+(fbm(vec2(x*1.6,f))-.5)*(.52-f*.08);float d=h-p.y;float cap=smoothstep(.10,.0,d-.10*fbm(vec2(x*9.,p.y*9.)));
  vec3 c=mix(hsv(fract(.60+hue),.45,.50-f*.10),vec3(.90,.95,1.)*(.86-f*.05),cap*step(f,1.5)+step(1.5,f)*(.78+.22*smoothstep(.3,0.,d)));if(f>1.5){float tx=x*17.;float tr=smoothstep(.5,.0,abs(fract(tx)-.5)*2.)*(.02+.05*h21(vec2(floor(tx),f)));c=mix(c,c,1.);if(d<0.&&-d<tr*.9)col=mix(col,hsv(fract(.55+hue),.6,.18+.05*f),.92);}
  col=mix(col,c,smoothstep(0.,.004,d));col=mix(col,hsv(fract(.58+hue),.2,.85),exp(-max(d,0.)*7.)*step(0.,d)*.0+.05);}
 for(int i=0;i<7;i++){float f=float(i);float s=5.+f*3.2;vec2 q=p*s;q.y+=t*(1.25-f*.06);q.x+=sin(t*.4+f+p.y*2.)*.5-(m.x*2.5*mz)*(p.y+.6)+f*3.;vec2 d=p-m;q-=d*exp(-dot(d,d)*26.)*(1.3*mz+pulse*5.)*s*.09;
  vec2 id=floor(q),g=fract(q)-.5;float r=h21(id+f);vec2 o=(vec2(h21(id+2.),h21(id+5.))-.5)*.7;float rr=.05+.09*r;col+=smoothstep(rr,rr*.25,length(g-o))*step(.45,r)*(.95-f*.09)*inten;}` + END;

  S.petals = C + `col=mix(hsv(fract(.95+hue),.26,1.),hsv(fract(.62+hue),.30,.93),smoothstep(-.4,.55,p.y+.18*sin(p.x*1.4)));float sd=length(p-vec2(-.34*AR()*.8,.2));col+=vec3(1.,.9,.78)*exp(-sd*4.)*.35;
 for(int i=0;i<3;i++){float f=float(i);float h=-.18-f*.12+(fbm(vec2(p.x*(1.3+f*.6)+f*4.+m.x*.06*f*mz,f))-.5)*.36;col=mix(col,mix(hsv(fract(.78+hue),.22,.88),hsv(fract(.93+hue),.46,.78),f/2.),smoothstep(0.,.006,h-p.y)*.85);}
 for(int i=0;i<8;i++){float f=float(i);float s=3.+f*1.25;vec2 q=p*s;q+=vec2(t*(.32+f*.02)+sin(t*.5+f)*.3,t*(.42-f*.012));q+=vec2(m.x*mz*.8,0.);vec2 d=p-m;q-=d*exp(-dot(d,d)*18.)*(1.2*mz+pulse*5.)*s*.12;q+=f*4.7;vec2 id=floor(q),g=fract(q)-.5;float r=h21(id+f*3.);g-=(vec2(h21(id+2.),h21(id+5.))-.5)*.5;
  float a=r*6.28+t*(.6+r);g=mat2(cos(a),-sin(a),sin(a),cos(a))*g;g.x/=.35+.65*abs(cos(t*(.7+r)+r*9.));float w=.17*(1.-pow(abs(g.y)/.24,2.))*(.65+g.y*1.3);float notch=smoothstep(.015,.05,length(g-vec2(0.,.25)));
  float k=smoothstep(.02,-.004+f*-.001,abs(g.x)-w)*step(abs(g.y),.24)*step(.52,r)*notch;col=mix(col,hsv(fract(.95+hue+r*.03),.20+.42*(.5-g.y*1.6)*r,1.)*(1.-.012*f)*(.92+.2*g.x),k*(.95-f*.06)*min(inten,1.));}` + END;

  S.clouds = C + `vec2 s=vec2(m.x*mz*.8,.02+m.y*.35*mz);col=mix(hsv(fract(.07+hue),.55,1.),hsv(fract(.61+hue),.58,.62),smoothstep(-.3,.55,p.y));col+=vec3(1.,.8,.55)*exp(-length(p-s)*3.6)*.55;
 for(int i=0;i<4;i++){float f=float(i);vec2 q=vec2(p.x*(1.25+f*.25)+t*(.018+f*.012)+f*7.,(p.y+.06*f)*(2.4-f*.2));vec2 d=p-m;q-=d*exp(-dot(d,d)*12.)*(.35*mz+pulse*.9);float n=fbm(q*1.6+fbm(q*2.4+t*.02)*.6);float cv=.50+(p.y-.12+f*.13)*.52;float k=smoothstep(cv,cv+.17,n);
  vec2 l=normalize(s-p+1e-3)*.07;float n2_=fbm((q+l)*1.6+fbm((q+l)*2.4+t*.02)*.6);float lit=clamp((n-n2_)*4.+.52,0.,1.);
  vec3 c=mix(hsv(fract(.76+hue),.36,.56),mix(vec3(1.,.96,.93),hsv(fract(.04+hue),.42,1.),.35+f*.08),lit);col=mix(col,c,k*(.72+f*.07));}
 col*=.95+.1*inten;` + END;

  S.dunes = STARS + C + `vec2 s=vec2(mix(.28*AR(),m.x,mz*.8),.17+m.y*.16*mz);col=mix(hsv(fract(.08+hue),.5,1.),hsv(fract(.98+hue),.52,.62),smoothstep(-.1,.5,p.y));float sd=length(p-s);col+=vec3(1.,.85,.6)*(smoothstep(.082,.077,sd)*.7+exp(-sd*5.)*.35);
 for(int i=0;i<6;i++){float f=float(i);float x=p.x*(1.-f*.07)+f*3.7+m.x*(.02+f*.03)*mz;float a=x*(1.5+f*.12)+f*2.;float r=.05-f*.105+.085*sin(a)+.045*sin(a*2.3+f)+.012*n2(vec2(x*6.,f));float sl=cos(a)*(1.5+f*.12)*.085+cos(a*2.3+f)*.24;float d=r-p.y;
  float lit=smoothstep(-.30,.30,sl*clamp((s.x-p.x)*3.,-1.,1.)+.06);float rp=sin((d*150.+sin(x*7.+d*22.)*3.)*(1.-f*.06))*.5+.5;
  vec3 c=mix(hsv(fract(.98+hue),.62,.30+.02*f),hsv(fract(.075+hue),.62,1.),lit*(.95-f*.06));c*=.91+.12*rp*smoothstep(0.,.09,d);c=mix(c,hsv(fract(.05+hue),.42,1.),(1.-f/5.)*.42);col=mix(col,c,smoothstep(0.,.003,d));
  float ws=exp(-abs(d+.006)*190.)*n2(vec2(x*20.-t*2.6,f+p.y*60.))*(.35+pulse);col+=vec3(1.,.85,.65)*ws*.5*inten;}` + END;

  S.skyline = STARS + C + `float hz=-.24;float y=p.y;float rf=0.;if(y<hz){rf=1.;y=2.*hz-y;y+=sin(p.y*150.+t*2.)*.005+sin(p.y*50.-t)*.006;}
 col=mix(hsv(fract(.90+hue),.62,.52),hsv(fract(.66+hue),.8,.09),smoothstep(-.26,.36,y));col+=stars(vec2(p.x,y)*24.,.07)*smoothstep(0.,.3,y);
 for(int i=0;i<4;i++){float f=float(i);float n=9.+f*-1.2;float x=(p.x+m.x*(.015+f*.03)*mz)*n+f*13.;float id=floor(x),fx=fract(x);float r=h21(vec2(id,f));float h=hz+.16+r*r*.46-f*.07;float ins=.03+.05*h21(vec2(id,f+3.));if(r>.7&&y>h-.07)ins+=.17;
  float k=step(ins,fx)*step(fx,1.-ins)*step(y,h);float an=step(.8,r)*step(abs(fx-.5),.012)*step(y,h+.06);vec3 c=mix(hsv(fract(.76+hue),.62,.27),hsv(fract(.70+hue),.75,.045),f/3.);
  vec2 g=vec2(fx*(5.+floor(r*4.)),(y-hz)*(52.-f*5.));vec2 gi=floor(g),gf=fract(g);float wr=h21(gi+id*3.7+f*17.);float lit=step(.60,wr+.05*sin(floor(t*.25+wr*20.)*9.));float wx=(id+.5-f*13.)/n;float md=length(vec2(p.x,y)-m);lit=max(lit,step(1.-exp(-md*6.)*mz*1.3-pulse*exp(-md*2.),wr));
  float win=step(.24,gf.x)*step(gf.x,.78)*step(.28,gf.y)*step(gf.y,.74)*lit*step(y,h-.012);c+=mix(hsv(fract(.10+hue),.5,1.),hsv(fract(.53+hue),.4,1.),step(.93,wr))*win*(.42+.17*f)*inten;col=mix(col,c,max(k,an));
  col+=vec3(1.,.15,.2)*an*exp(-abs(y-h-.058)*260.)*(.5+.5*sin(t*2.+r*20.))*2.;col+=hsv(fract(.90+hue),.6,1.)*.028;}
 if(rf>.5){col*=.52;col+=hsv(fract(.62+hue),.7,.05);}` + END;

  S.reef = C + `float dp=uv.y;col=mix(hsv(fract(.60+hue),.92,.10),hsv(fract(.51+hue),.72,.82),pow(dp,1.35));
 vec2 q=vec2(p.x*(1.6-dp*.4),p.y*2.6)*3.2;vec2 d=p-m;float md=length(d);q+=d*sin(md*24.-t*6.)*exp(-md*4.)*(.9*mz+pulse*3.);vec2 w=q;float c=0.;
 for(int i=0;i<4;i++){float f=float(i)+1.;w=q+vec2(cos(t*.5/f+w.x*1.1)+sin(t*.4-w.y*1.3),sin(t*.45-w.y*1.2)+cos(t*.6/f+w.x*1.4));c+=.027/abs(sin(w.x*.9+w.y*.7+f)*.5+.012);}
 c=pow(clamp(c*.62,0.,1.6),1.7);col+=hsv(fract(.48+hue),.35,1.)*c*(.10+.42*dp)*inten;
 float an=p.x*.9+(.75-p.y)*(p.x*.42);float ray=pow(n2(vec2(an*7.+t*.12,t*.08)),2.)*.8+pow(n2(vec2(an*17.-t*.1,3.)),3.)*.5;col+=hsv(fract(.49+hue),.4,1.)*ray*pow(dp,1.4)*.5;
 for(int i=0;i<5;i++){float f=float(i);float s=5.+f*2.6;vec2 g=p*s+vec2(sin(t*.6+p.y*4.+f)*.22+f*3.3,-t*(.5+f*.11));g-=d*exp(-md*md*22.)*mz*s*.12;vec2 id=floor(g),h=fract(g)-.5;float r=h21(id+f);h-=(vec2(h21(id+1.),h21(id+4.))-.5)*.6;float rr=.05+.11*r;float l=length(h);float b=smoothstep(rr,rr-.022,l)*step(.80,r);
  col+=b*(.10+.75*smoothstep(rr*.55,rr,l)+smoothstep(rr*.36,0.,length(h-vec2(-.35,.4)*rr))*.9)*vec3(.7,.95,1.)*.62;}` + END;

  S.kaleido = C + `vec2 q=p-m*.10*mz;float r=length(q),a=atan(q.y,q.x)+t*.035;float n=6.2831/10.;a=abs(mod(a,n)-n*.5);q=vec2(cos(a),sin(a))*r;q+=vec2(sin(t*.09),cos(t*.07))*.32+m*.35*mz;
 float s=1.;vec3 ac=vec3(0.);for(int i=0;i<5;i++){float f=float(i);q=abs(q)-vec2(.31+.05*sin(t*.11),.21);float an=.62+.10*sin(t*.08+f);q=mat2(cos(an),-sin(an),sin(an),cos(an))*q*1.38;s*=1.38;float d=abs(length(q)-.38-.08*pulse)/s;float l=.0032/(d+.0012);ac+=hsv(fract(hue+.58+f*.115+r*.45+t*.012),.72,1.)*min(l,1.6)*(.42-.04*f);
  float fl=smoothstep(.36,.0,length(q));ac+=hsv(fract(hue+.80+f*.09-r*.3),.75,1.)*fl*.10;}
 col=1.-exp(-ac*2.6*inten);col*=1.-r*.45;` + END;

  S.topo = `float H(vec2 q,vec2 m,float t,float z,float pl){vec2 d=q-m;return fbm(q*1.35+vec2(t*.02,-t*.014)+fbm(q*.9+t*.015)*.7)*1.25+exp(-dot(d,d)*9.)*.40*z+sin(length(d)*30.-t*6.)*exp(-length(d)*4.)*pl*.12;}\n` + C + `
 float e=1.4/res.y;float h=H(p,m,t,mz,pulse);vec2 g=vec2(H(p+vec2(e,0.),m,t,mz,pulse)-h,H(p+vec2(0.,e),m,t,mz,pulse)-h)/e;float k=h*17.;float w=max(length(g)*17.*e,.004);float d=abs(fract(k)-.5);float l=smoothstep(.5-w*1.7,.5-w*.5,d);float mj=step(4.5,mod(floor(k+.5),5.)+.6);
 float sh=dot(normalize(vec3(-g*.5,1.)),normalize(vec3(-.5,.6,.7)));vec3 a=mix(hsv(fract(.62+hue),.72,.12),hsv(fract(.47+hue),.62,.42),smoothstep(.25,.75,h));a=mix(a,hsv(fract(.08+hue),.62,.92),smoothstep(.72,1.12,h));col=a*(.42+.78*sh);
 col+=mix(vec3(.65,.9,.95),vec3(1.,.86,.66),smoothstep(.6,1.,h))*l*(.26+.42*mj)*inten;` + END;

  S.hex = `vec4 hx(vec2 q){vec2 r=vec2(1.,1.7320508),h=r*.5;vec2 a=mod(q,r)-h,b=mod(q-h,r)-h;vec2 g=dot(a,a)<dot(b,b)?a:b;return vec4(g,q-g);}\n` + C + `vec2 q=p*13.;vec4 h=hx(q);vec2 c=h.zw/13.;float md=length(c-m);vec2 a=abs(h.xy);float d=max(dot(a,normalize(vec2(1.,1.7320508))),a.x);
 float r=h21(floor(h.zw*2.+.5));float wv=.5+.5*sin(length(c)*7.-t*.8+fbm(c*2.+t*.05)*7.);float hot=exp(-md*4.6)*mz+pulse*exp(-abs(md-(1.-pulse)*1.3)*9.);float lift=wv*.34+hot;
 float sz=.47-.05*lift;float in_=smoothstep(sz,sz-.022,d);float ed=smoothstep(.06,.0,abs(d-sz+.018));vec3 cc=hsv(fract(hue+.60+wv*.13+hot*.30+r*.05),.80-.25*hot,1.);
 float bev=dot(normalize(h.xy+1e-3),vec2(-.5,.85))*smoothstep(.12,.45,d);col=hsv(fract(.66+hue),.7,.018);col=mix(col,cc*(.05+.60*lift*lift+.10*r)*(1.+bev*.55),in_);col+=cc*ed*(.10+lift*.85)*inten;col+=cc*hot*.08*(1.-in_)*4.;` + END;

  S.dots = C + `for(int i=0;i<30;i++){float f=float(i)/29.;float z=mix(4.2,.62,f);float x=p.x*z*1.0;float n=9.;float gx=x*n+(mod(float(i),2.)*.5);float id=floor(gx);float wx=(id+.5-mod(float(i),2.)*.5)/n;float wz=z*1.5;
  float h=sin(wx*2.1+t*.7)*.10+sin(wz*2.6-t*.9+wx)*.12+sin((wx+wz)*1.6+t*.5)*.08;vec2 sp=vec2(wx/z,(-.62+h)/z*1.0+.22);float md=length(sp-m);h+=exp(-md*md*24.)*mz*.42+sin(md*22.-(1.-pulse)*14.)*pulse*exp(-md*3.)*.32;sp.y=(-.62+h)/z+.22;
  float r=.0105/z*(1.+h*2.4)+.0011;float d=length(p-sp);float k=smoothstep(r+.0016,r-.0006,d)+exp(-d/r*1.25)*.20;col+=hsv(fract(hue+.56+h*.75+wx*.035),.72,1.)*k*(.25+f*.95)*(.75+h*1.6)*inten;}
 col+=hsv(fract(.66+hue),.75,.075)*(1.-uv.y*.7);` + END;

  S.storm = `float bolt(vec2 p,vec2 a,vec2 b,float s){float k=clamp((a.y-p.y)/(a.y-b.y+1e-3),0.,1.);float x=mix(a.x,b.x,k);float e=sin(k*3.1416);x+=(n2(vec2(k*7.,s))-.5)*.30*e+(n2(vec2(k*24.,s+5.))-.5)*.10*e+(n2(vec2(k*80.,s+9.))-.5)*.022;float d=abs(p.x-x);float in_=step(b.y,p.y);return (.0019/(d+.0011)+.012/(d+.05)*.8)*in_;}\n` + C + `
 float cy=floor(t*.31),ph=fract(t*.31);float r=h21(vec2(cy,3.));float fl=exp(-ph*9.)*(.7+.3*sin(ph*150.))*step(.2,r);float hit=pulse*pulse*(.7+.3*sin(time*60.));vec2 a=vec2((r-.5)*AR()*.9,.42),b=vec2(a.x+(h21(vec2(cy,7.))-.5)*.5,-.30);
 vec2 q=vec2(p.x*1.25+t*.03,p.y*2.1);float n=fbm(q*1.8+fbm(q*2.6-t*.05)*1.1);float n3=fbm(q*4.+t*.06);float top=smoothstep(-.28,.42,p.y);float dens=smoothstep(.28,.82,n*.85+n3*.25);
 vec3 lo=hsv(fract(.68+hue),.60,.09),hi=hsv(fract(.60+hue),.34,.74);col=mix(hsv(fract(.60+hue),.42,.20),mix(lo,hi,dens),top);col+=hsv(fract(.52+hue),.4,.17)*exp(-abs(p.y+.30)*9.);
 vec3 lc=hsv(fract(.68+hue),.28,1.);col+=lc*(fl*exp(-length(p-a)*2.1)+hit*exp(-length(p-vec2(m.x,.42))*2.1)+mz*.16*exp(-length(p-m)*5.))*(.25+dens*1.5)*inten;
 col+=lc*bolt(p,a,b,cy)*fl*.9+lc*bolt(p,vec2(m.x*.8,.46),m,floor(time*14.))*hit*1.1;
 float gd=-.30+(fbm(vec2(p.x*2.4,8.))-.5)*.12;col=mix(col,hsv(fract(.62+hue),.5,.022),smoothstep(0.,.005,gd-p.y));
 for(int i=0;i<3;i++){float f=float(i);vec2 g=vec2(p.x*(48.+f*26.)+p.y*(9.+m.x*18.*mz),p.y*(3.2+f)+t*(5.6+f));float rr=h21(floor(g)+f*7.);col+=vec3(.6,.7,.9)*step(.86,rr)*smoothstep(.5,.1,abs(fract(g.x)-.5))*smoothstep(0.,.5,fract(g.y))*.07*(1.+fl*3.+hit*3.);}` + END;

  S.planet = STARS + C + `vec2 c=vec2(.16*AR(),-.02)-m*.05*mz;vec2 q=p-c;float R=.265;vec3 L=normalize(vec3(mix(-.75,m.x*1.7-c.x,mz),mix(.42,m.y*1.7,mz),.48));
 col+=stars(p*20.+m*.3,.09)+stars(p*46.,.07)*.6;col+=hsv(fract(.74+hue),.75,1.)*pow(fbm(p*1.7+3.),3.)*.42+hsv(fract(.52+hue),.7,1.)*pow(fbm(p*2.1+9.),4.)*.42;
 float an=-.36;vec2 rq=mat2(cos(an),-sin(an),sin(an),cos(an))*q;vec2 e=vec2(rq.x,rq.y/.27);float rr=length(e)/R;float band=smoothstep(1.32,1.38,rr)*smoothstep(2.35,2.28,rr)*(.35+.65*n2(vec2(rr*26.,2.)))*(1.-.85*smoothstep(.025,.0,abs(rr-1.96)));vec3 rc=mix(hsv(fract(.09+hue),.34,1.),hsv(fract(.95+hue),.42,.9),smoothstep(1.4,2.3,rr));
 float d=length(q)/R;float front=step(rq.y,0.);float shd=1.-.88*smoothstep(1.02,.92,length(rq-dot(rq,normalize(L.xy))*normalize(L.xy))/R)*step(dot(rq,L.xy),0.);vec3 ring=rc*band*.92*shd*inten;
 col=mix(col,ring,band*(1.-front)*.95);
 if(d<1.){vec3 n=vec3(q/R,sqrt(1.-d*d));vec2 tq=mat2(cos(an),-sin(an),sin(an),cos(an))*n.xy;float la=tq.y*5.5;float lo=atan(tq.x,n.z)+t*.05;float w=fbm(vec2(lo*2.4,la*1.6)+fbm(vec2(lo*4.,la*3.))*.7);float b=.5+.5*sin(la*2.6+w*4.2);vec3 s=mix(hsv(fract(.05+hue),.62,.92),hsv(fract(.98+hue),.45,1.),b);s=mix(s,hsv(fract(.12+hue),.28,1.),smoothstep(.62,.95,w));float df=max(dot(n,L),0.);col=s*(df*1.12+.018)+hsv(fract(.05+hue),.6,1.)*pow(1.-n.z,3.)*(.12+df)*.75;}
 else col+=hsv(fract(.05+hue),.6,1.)*exp(-(d-1.)*13.)*.35*max(0.,.35+dot(normalize(q),L.xy));
 col=mix(col,ring,band*front*.95);col+=pulse*rc*band*.5;` + END;

  S.reeded = C + `float n=30.;float x=p.x*n;float f=fract(x)-.5,id=floor(x);float ln=f*abs(f)*2.;vec2 q=p;q.x=(id+.5)/n+ln*.42*inten;q.y+=.012*sin(id*.7);float tt=t*.22;vec2 w=q+.10*vec2(sin(q.y*3.+tt),cos(q.x*3.-tt));
 vec3 ac=vec3(0.);float ws=0.;for(int i=0;i<5;i++){float k=float(i);vec2 c=vec2(sin(tt*(.7+k*.13)+k*2.2)*.62*AR(),cos(tt*(.6+k*.17)+k*1.4)*.42);if(i==4)c=mix(c,m,mz*.92);float d=length(w-c);float g=1./pow(d*d+.018,1.7);vec3 cc=i==4?hsv(fract(hue+.09),.72,1.):hsv(fract(hue+.60+k*.115),.80,.95);if(i==1)cc*=.10;ac+=cc*g;ws+=g;}
 col=ac/ws;col*=.80+.34*smoothstep(-.5,.5,f);col+=pow(smoothstep(.30,.5,f),3.)*.20;col*=1.-pow(smoothstep(.34,.5,-f),2.)*.42;col+=pulse*.07;col=mix(col,col*col*(3.-2.*col),.55);` + END;

  S.paper = C + `col=hsv(fract(.12+hue),.30,1.);float sh=1.;for(int i=0;i<8;i++){float f=float(i);float px=p.x+m.x*(f-3.)*.028*mz;float a=px*(1.7+.33*f)+f*2.1+t*.10*(1.+.12*f);float h=.40-f*.118+.075*sin(a)+.035*sin(a*2.1+f*1.7);float g=exp(-(p.x-m.x)*(p.x-m.x)*8.)*(.055*mz+.10*pulse*sin(f*1.3+time*5.));h+=g;
  float d=h-p.y;float s=exp(-max(-d,0.)*24.)*step(d,0.);col*=1.-s*.42;float tx=n2(p*vec2(260.,260.)+f*9.)*.035+fbm(p*40.+f)*.03;vec3 c=hsv(fract(hue+.06-f*.052),.42+.055*f,1.-f*.068);c=c*(.965+tx)+.10*exp(-max(d,0.)*85.);col=mix(col,c,smoothstep(0.,.0022,d));}
 col*=.94+.06*inten;` + END;

  A.CAP = { hole: .75, clouds: .75, ocean: 1, fireflies: 1, dots: 1, storm: 1, galaxy: 1, topo: 1, petals: 1.25, snow: 1.25 };
  A.LIST.unshift({ id: 'xdr', name: 'XDR Ribbons', tag: 'Ribbons of light on true black, made for XDR and OLED', sw: ['#000', '#ff3d7f', '#3f7bff'] });
  A.LIST.push(
    { id: 'ocean', name: 'Golden Hour', tag: 'Open sea at sunset, the sun follows you', sw: ['#1d2a5c', '#ff9a5c', '#ffd28a'] },
    { id: 'hole', name: 'Event Horizon', tag: 'A black hole that bends light, tilt it with your cursor', sw: ['#000', '#ff8a3d', '#fff0d8'] },
    { id: 'galaxy', name: 'Spiral', tag: 'A turning galaxy you can lean', sw: ['#05050f', '#5b7bff', '#ff7ac6'] },
    { id: 'planet', name: 'Ringworld', tag: 'Your cursor is the sun', sw: ['#0a0716', '#ff9a7a', '#ffd9b0'] },
    { id: 'synth', name: 'Night Drive', tag: 'Neon grid that glows under you', sw: ['#1a0836', '#ff3da8', '#ffb347'] },
    { id: 'skyline', name: 'Skyline', tag: 'Windows light up where you point', sw: ['#140c2c', '#7a2f7a', '#ffd28a'] },
    { id: 'code', name: 'Signal', tag: 'Digital rain that heats up near you', sw: ['#010a05', '#1bff7a', '#0a3a22'] },
    { id: 'reef', name: 'Shallows', tag: 'Sunlit water, bubbles move aside', sw: ['#02234a', '#14a0c8', '#b8fff4'] },
    { id: 'storm', name: 'Thunderhead', tag: 'Click to call down lightning', sw: ['#0b0f1c', '#4d5b86', '#d9d4ff'] },
    { id: 'clouds', name: 'Cloudline', tag: 'Part the clouds, move the sun', sw: ['#5b6fb0', '#ffc6a0', '#fff'] },
    { id: 'dunes', name: 'Dunes', tag: 'Drag the sun across the desert', sw: ['#5c2038', '#ff9d52', '#ffd9a0'] },
    { id: 'snow', name: 'First Snow', tag: 'Your cursor is the wind', sw: ['#4a628f', '#c5d8f0', '#fff'] },
    { id: 'petals', name: 'Blossom', tag: 'Brush the petals aside', sw: ['#cfd6f5', '#ffc4dc', '#ff9ac0'] },
    { id: 'fireflies', name: 'Fireflies', tag: 'They come to you', sw: ['#04140f', '#1c4a3c', '#ffe97a'] },
    { id: 'lava', name: 'Lava Lamp', tag: 'Warm wax that reaches for you', sw: ['#3a0a3c', '#ff3d6a', '#ff9a3d'] },
    { id: 'reeded', name: 'Fluted Glass', tag: 'Color behind ribbed glass', sw: ['#2a1cff', '#ff5fa8', '#ffb05c'] },
    { id: 'paper', name: 'Paper Hills', tag: 'Cut paper layers that rise to meet you', sw: ['#ffe2b0', '#ff8a7a', '#8a2f6a'] },
    { id: 'topo', name: 'Contour', tag: 'Raise a mountain with your cursor', sw: ['#0a1a30', '#2f7d6c', '#ffb36b'] },
    { id: 'hex', name: 'Hive', tag: 'Tiles that light up around you', sw: ['#04060f', '#3f5bff', '#ff6fd0'] },
    { id: 'dots', name: 'Dot Wave', tag: 'A sea of points you can lift', sw: ['#05070f', '#3fb8ff', '#a66bff'] },
    { id: 'kaleido', name: 'Kaleidoscope', tag: 'Turn the glass with your cursor', sw: ['#0a0618', '#5f7bff', '#ff7ac6'] }
  );
})();
