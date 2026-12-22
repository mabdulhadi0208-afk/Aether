/* Aether wallpaper engine: interactive WebGL live wallpapers. */
(function () {
  'use strict';
  const VS = 'attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const HEAD = `precision highp float;varying vec2 uv;
uniform vec2 res;uniform float time,hue,speed,pulse,inten,ng;uniform vec3 mouse;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n2(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
vec3 hrot(vec3 c,float a){vec3 k=vec3(.57735);float ca=cos(a);return c*ca+cross(k,c)*sin(a)+k*dot(k,c)*(1.-ca);}
vec3 hsv(float h,float s,float v){vec3 k=clamp(abs(mod(h*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.);return v*mix(vec3(1.),k,s);}
float AR(){return res.x/res.y;}
`;

  /* ---------------- shader-only wallpapers ---------------- */
  const SHADERS = {
    chrome: `
float H(vec2 p,float t){vec2 q=vec2(fbm(p+t),fbm(p+vec2(5.2,1.3)-t));vec2 r=vec2(fbm(p+3.5*q+vec2(1.7,9.2)+t*.6),fbm(p+3.5*q+vec2(8.3,2.8)-t*.5));return fbm(p+3.*r);}
void main(){vec2 p=(uv-.5)*vec2(AR(),1.)*1.05;vec2 m=(mouse.xy-.5)*vec2(AR(),1.)*1.05;
 vec2 d=p-m;float dl=dot(d,d);p-=d*(.35+pulse*.6)*exp(-dl*2.5)*(.4+mouse.z*.6);
 float t=time*.06*speed;float e=.02;float h=H(p,t);float hx=H(p+vec2(e,0.),t)-h,hy=H(p+vec2(0.,e),t)-h;
 vec3 n=normalize(vec3(-hx/e*.55,-hy/e*.55,1.));vec3 r=reflect(vec3(0.,0.,-1.),n);
 float band=.5+.5*cos(6.2831*(r.y*1.1+h*1.6+vec3(0.,.08,.16)).x);
 vec3 sky=mix(vec3(.02,.025,.04),vec3(.85,.9,1.),smoothstep(-.2,.9,r.y));
 vec3 col=mix(sky*.25,sky,band);col+=pow(max(dot(r,normalize(vec3(.4,.6,.7))),0.),40.)*1.4;
 col+=hsv(fract(.58+hue+h*.35),.55,1.)*.35*(1.-band)*inten;
col*=1.-dot(uv-.5,uv-.5)*.9;gl_FragColor=vec4(col,1.);}`,
    aurora: `
void main(){vec2 p=uv;p.x*=AR();float t=time*.05*speed;vec2 m=mouse.xy*vec2(AR(),1.);
 vec3 col=mix(vec3(.004,.01,.03),vec3(.02,.05,.12),p.y);
 vec2 sp=floor(uv*res/1.5);float st=step(.997,h21(sp));col+=st*(.5+.5*sin(time*2.+h21(sp+3.)*40.))*smoothstep(.3,.9,uv.y);
 for(int i=0;i<4;i++){float fi=float(i);float bend=(m.x-p.x)*.25*exp(-pow((p.x-m.x)*2.,2.))*mouse.z;
  float w=fbm(vec2(p.x*.9+fi*3.1+t+bend,t*.6+fi));float yc=.52+fi*.07+(w-.5)*.55;
  float band=exp(-pow((p.y-yc)*(4.5-fi*.5),2.));float rays=fbm(vec2(p.x*22.+w*8.+fi*9.,t*3.));
  float curt=band*smoothstep(yc-.25,yc,p.y)*(.35+rays*1.2);
  vec3 c=mix(hsv(fract(.38+hue+fi*.04),.85,1.),hsv(fract(.78+hue),.6,1.),smoothstep(yc,yc+.25,p.y));
  col+=c*curt*(.42-fi*.06)*(1.+exp(-length(p-m)*3.)*mouse.z*.8+pulse*.8)*inten;}
 float ridge=.16+fbm(vec2(uv.x*3.,1.))*.16+fbm(vec2(uv.x*9.,2.))*.05;float mt=smoothstep(ridge+.004,ridge,uv.y);
 col=mix(col,vec3(.003,.006,.012),mt);
 col*=1.-dot(uv-.5,uv-.5)*.7;gl_FragColor=vec4(col,1.);}`,
    mesh: `
void main(){vec2 p=uv*vec2(AR(),1.);float t=time*.08*speed;
 vec2 w=p+(vec2(fbm(p*1.2+t),fbm(p*1.2-t+4.))-.5)*.5;
 vec3 acc=vec3(0.);float ws=0.;
 for(int i=0;i<6;i++){float fi=float(i);
  vec2 c=vec2(.5*AR()+sin(t*(.7+fi*.13)+fi*2.1)*.55*AR(),.5+cos(t*(.6+fi*.17)+fi*1.3)*.45);
  if(i==5)c=mix(c,mouse.xy*vec2(AR(),1.),mouse.z*.85);
  float d=length(w-c);float k=1./pow(d*d+.04,1.6);
  vec3 col=hsv(fract(hue+.55+fi*.09+sin(t+fi)*.03),.62+.1*sin(fi),1.);
  if(i==5)col=hsv(fract(hue+.95),.5,1.);acc+=col*k;ws+=k;}
 vec3 col=acc/ws;col=mix(col,col*col,.35);col*=.92+.12*fbm(p*3.+t)*inten;col+=pulse*.08;
 col+=(h21(uv*res+fract(time)*91.)-.5)*ng;gl_FragColor=vec4(col,1.);}`,
    warp: `
vec3 layer(vec2 p,float z){vec2 g=p*mix(26.,1.2,z);vec2 id=floor(g),f=fract(g)-.5;float r=h21(id);if(r<.55)return vec3(0.);
 vec2 o=(vec2(h21(id+1.7),h21(id+3.3))-.5)*.7;vec2 d=f-o;float s=.02+.06*h21(id+5.);
 vec2 dir=normalize(p+1e-4);float along=dot(d,dir),across=dot(d,vec2(-dir.y,dir.x));float streak=(1.+pulse*14.+speed*2.)*z*z;
 float star=exp(-(across*across)/(s*s*.04))*exp(-(along*along)/(s*s*(.04+streak*.6)));
 return hsv(fract(hue+.55+r*.25),.35*r,1.)*star*z;}
void main(){vec2 p=(uv-.5)*vec2(AR(),1.);p-=(mouse.xy-.5)*.5*mouse.z;float t=time*.06*(speed+pulse*3.);
 float a=t*.15;p*=mat2(cos(a),-sin(a),sin(a),cos(a));vec3 col=vec3(0.);
 for(int i=0;i<6;i++){float fi=float(i)/6.;float z=fract(fi+t);float fade=smoothstep(0.,.25,z)*(1.-smoothstep(.9,1.,z));col+=layer(p+fi*7.3,z)*fade*1.4;}
 float neb=fbm(p*2.5+t*.3);col+=hsv(fract(hue+.7+neb*.2),.7,1.)*pow(neb,3.)*.35*inten;col+=hsv(fract(hue+.55),.6,1.)*.06*exp(-length(p)*3.);
 gl_FragColor=vec4(col,1.);}`
  };

  Engine.SHADERS = SHADERS;
  /* ---------------- engine ---------------- */
  function Engine(canvas, opts) {
    opts = opts || {};
    const attrs = { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: !!opts.preserve, powerPreference: 'high-performance' };
    let gl = canvas.getContext('webgl2', attrs), gl2 = !!gl;
    if (!gl) gl = canvas.getContext('webgl', attrs) || canvas.getContext('experimental-webgl', attrs);
    if (!gl) throw new Error('WebGL unavailable');
    const self = this;
    /* Wide P3 color, so vivid scenes use everything an XDR or OLED panel can show. */
    try { if ('drawingBufferColorSpace' in gl && window.matchMedia && matchMedia('(color-gamut: p3)').matches) { gl.drawingBufferColorSpace = 'display-p3'; if ('unpackColorSpace' in gl) gl.unpackColorSpace = 'display-p3'; } } catch (e) {}
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (opts.onlost) opts.onlost(); });
    canvas.addEventListener('webglcontextrestored', () => { if (opts.onrestored) opts.onrestored(); });
    /* half-float render targets */
    let HF = null;
    if (gl2) { if (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')) HF = { i: gl.RGBA16F, f: gl.RGBA, t: gl.HALF_FLOAT, lin: true }; }
    else { const e = gl.getExtension('OES_texture_half_float'); if (e) { HF = { i: gl.RGBA, f: gl.RGBA, t: e.HALF_FLOAT_OES, lin: !!gl.getExtension('OES_texture_half_float_linear') }; gl.getExtension('EXT_color_buffer_half_float'); } }
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const compile = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const progCache = {};
    function prog(fs, vs) {
      const key = (vs || '') + fs; if (progCache[key]) return progCache[key];
      const p = gl.createProgram(); gl.attachShader(p, compile(gl.VERTEX_SHADER, vs || VS)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
      gl.bindAttribLocation(p, 0, vs ? 'a' : 'p'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); const l = gl.getUniformLocation(p, info.name); l._t = info.type; u[info.name.replace(/\[0\]$/, '')] = l; }
      return (progCache[key] = { p, u });
    }
    function tex(w, h, hf, linear) {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      const f = linear && (!hf || HF.lin) ? gl.LINEAR : gl.NEAREST;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (hf) gl.texImage2D(gl.TEXTURE_2D, 0, HF.i, w, h, 0, HF.f, HF.t, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      return t;
    }
    function fbo(w, h, hf, linear) {
      const t = tex(w, h, hf, linear), fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { t, fb, w, h, ok, free() { gl.deleteTexture(t); gl.deleteFramebuffer(fb); } };
    }
    function dfbo(w, h, hf, linear) {
      const a = fbo(w, h, hf, linear), b = fbo(w, h, hf, linear);
      return { read: a, write: b, w, h, ok: a.ok && b.ok, swap() { const x = this.read; this.read = this.write; this.write = x; }, free() { a.free(); b.free(); } };
    }
    let unit = 0;
    function use(pr, un) {
      gl.useProgram(pr.p); unit = 0;
      for (const k in un) {
        const l = pr.u[k]; if (l == null) continue; const v = un[k];
        if (typeof v === 'number') gl.uniform1f(l, v);
        else if (v && v.t !== undefined && v.fb) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v.t); gl.uniform1i(l, unit++); }
        else if (v instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(l, unit++); }
        else if (l._t === gl.FLOAT) gl.uniform1fv(l, v);
        else if (v.length === 2) gl.uniform2f(l, v[0], v[1]);
        else if (v.length === 3) gl.uniform3f(l, v[0], v[1], v[2]);
        else if (v.length === 4) gl.uniform4f(l, v[0], v[1], v[2], v[3]);
        else if (v.length > 4) gl.uniform4fv(l, v);
      }
    }
    function draw(target) {
      gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      if (target) { gl.bindFramebuffer(gl.FRAMEBUFFER, target.fb); gl.viewport(0, 0, target.w, target.h); }
      else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    /* Very large pictures are scaled to what the graphics chip takes, keeping wide color. */
    function fit(im) {
      const max = Math.min(5120, gl.getParameter(gl.MAX_TEXTURE_SIZE)), w = im.naturalWidth, h = im.naturalHeight, s = max / Math.max(w, h);
      if (s >= 1) return im;
      const c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s);
      const x = c.getContext('2d', { colorSpace: gl.unpackColorSpace || 'srgb' }) || c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); return c;
    }
    function loadImage(src, cb) {
      const im = new Image(); im.crossOrigin = 'anonymous';
      im.onload = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fit(im)); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(p => gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR));
        [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(p => gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE));
        /* Fine detail stays smooth instead of shimmering when a big picture is drawn smaller. */
        if (gl2) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const af = gl.getExtension('EXT_texture_filter_anisotropic'); if (af) gl.texParameterf(gl.TEXTURE_2D, af.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
        cb(t, im.naturalWidth / im.naturalHeight); };
      im.onerror = () => cb(null, 1); im.src = src;
    }

    /* shared state */
    const P = { x: .5, y: .5, px: .5, py: .5, down: false, wasDown: false, moved: false, last: -1e9, active: 0, sx: .5, sy: .5, clicks: [] };
    const params = { hue: 0, speed: 1, inten: 1, bright: 0, contr: 1, sat: 1, blur: 0, grain: .25, vig: .35, vspeed: 1, fps: 0 };
    let pulse = 0, time = 0, paused = false, cur = null, curId = null, media = opts.media || null, medias = [];
    function getMedia(def) {
      const isVid = media && media.kind === 'video', src = media ? media.src : (opts.imgBase || 'img/') + def;
      const m = { tex: null, ia: 16 / 9, update() {}, free() {}, pause() {} };
      if (isVid) {
        const v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.crossOrigin = 'anonymous'; v.preload = 'auto'; v.src = src;
        const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(p => gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR));
        [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(p => gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE));
        const play = () => { const p = v.play(); if (p && p.catch) p.catch(() => {}); }; play();
        m.update = () => { if (v.readyState >= 2 && v.videoWidth) { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); m.tex = t; m.ia = v.videoWidth / v.videoHeight; } const r = Math.max(.1, Math.min(4, params.vspeed || 1)); if (v.playbackRate !== r) v.playbackRate = r; if (v.paused && !paused) play(); };
        m.pause = b => { b ? v.pause() : play(); };
        m.free = () => { v.pause(); v.removeAttribute('src'); v.load(); gl.deleteTexture(t); medias = medias.filter(x => x !== m); };
      } else {
        loadImage(src, (t, a) => { m.tex = t; m.ia = a; });
        m.free = () => { if (m.tex) gl.deleteTexture(m.tex); medias = medias.filter(x => x !== m); };
      }
      medias.push(m); return m;
    }
    this.params = params;
    const ctx = { gl, gl2, HF, prog, fbo, dfbo, use, draw, loadImage, getMedia, P, params, canvas, HEAD, get time() { return time; }, get pulse() { return pulse; }, imgBase: opts.imgBase || 'img/' };

    const factories = {};
    Object.keys(SHADERS).forEach(k => {
      factories[k] = c => { const pr = c.prog(HEAD + SHADERS[k]); return { frame() { c.use(pr, uni()); c.draw(null); } }; };
    });
    function uni() { return { res: [canvas.width, canvas.height], time, hue: params.hue, speed: params.speed, inten: params.inten, pulse, ng: opts.grain == null ? .012 : opts.grain, mouse: [P.sx, P.sy, P.active] }; }
    ctx.uni = uni;
    Object.assign(factories, Engine.extra);

    /* Soft scenes look identical at low resolution, so they render fewer pixels. */
    const CAP = Object.assign({ mesh: .5, aurora: 1, chrome: 1, warp: 1.25 }, Engine.CAP);
    let auto = 1, slow = 0, tick = 0;
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, opts.maxDpr || 1.5, CAP[curId] || 9) * (SHADERS[curId] ? auto : 1);
      const w = Math.max(2, Math.floor(canvas.clientWidth * dpr)), h = Math.max(2, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; if (cur && cur.resize) cur.resize(); }
    }
    this.set = function (id) {
      if (!factories[id]) id = 'mesh';
      if (cur && cur.destroy) cur.destroy();
      curId = id; auto = 1; slow = 0; self.rewarm && self.rewarm(); resize();
      try { cur = factories[id](ctx); if (cur === null) { curId = 'mesh'; cur = factories.mesh(ctx); } }
      catch (e) { console.error(e); curId = 'mesh'; cur = factories.mesh(ctx); }
      return curId;
    };
    this.current = () => curId;
    this.setParams = p => Object.assign(params, p);
    this.setMedia = (src, kind) => { media = src ? { src, kind: kind || (/^data:video|\.(mp4|mov|m4v|webm)(\?|$)/i.test(src) ? 'video' : 'image') } : null; if (curId) self.set(curId); };
    this.setImage = src => self.setMedia(src, 'image');
    this.media = () => media;
    /* pointer in normalized coords, y up. */
    this.pointer = function (x, y, down) {
      if (x < 0) { P.down = false; return; }
      P.moved = true; P.x = x; P.y = y; P.last = time;
      if (down && !P.down) { P.clicks.push([x, y]); pulse = 1; }
      P.down = !!down;
    };
    /* An extra finger: a splash without moving the main pointer. */
    this.tap = (x, y) => { P.clicks.push([x, y]); pulse = 1; if (!P.down) { P.x = P.px = x; P.y = P.py = y; P.last = time; } };
    /* A paused scene still draws its opening frames, so it is never a black screen. */
    let warm = 0;
    this.info = () => ({ id: curId, time: +time.toFixed(2), paused, w: canvas.width, h: canvas.height, gl: gl2 ? 2 : 1, frames: warm });
    this.pause = b => { paused = b; medias.forEach(m => m.pause(b)); };
    this.hasHF = !!HF;
    this.rewarm = () => { warm = 0; };

    let lastT = performance.now(), raf = 0;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (paused && warm > 90) { lastT = now; return; }
      if (params.fps > 0 && now - lastT < 1000 / params.fps - 3) return;
      const raw = now - lastT;
      let dt = Math.min(raw / 1000, 1 / 20); lastT = now;
      /* Drop resolution a step when a scene cannot hold a smooth frame rate. */
      if (!params.fps && raw < 250) { slow += raw > 24 ? 1 : -.5; if (slow < 0) slow = 0; if (slow > 40 && auto > .5) { auto = Math.max(.5, auto - .2); slow = 0; tick = 0; } }
      if (tick++ % 20 === 0) resize();
      time += dt; warm++;
      const idle = time - P.last > 2.2;
      P.active += ((idle ? 0 : 1) - P.active) * Math.min(1, dt * 2.5);
      if (idle) { const t = time * .11; P.tx = .5 + Math.sin(t * 1.3) * .32; P.ty = .5 + Math.sin(t * 1.7 + 1.2) * .28; }
      const tx = idle ? P.tx : P.x, ty = idle ? P.ty : P.y, k = Math.min(1, dt * (idle ? 1.5 : 9));
      P.sx += (tx - P.sx) * k; P.sy += (ty - P.sy) * k;
      pulse = Math.max(0, pulse - dt * 1.4);
      if (cur) cur.frame(dt, time);
      P.px = P.x; P.py = P.y; P.moved = false; P.clicks.length = 0; P.wasDown = P.down;
    }
    raf = requestAnimationFrame(frame);
    this.destroy = () => { cancelAnimationFrame(raf); if (cur && cur.destroy) cur.destroy(); };
    this.set(opts.id || 'fluid');
  }
  Engine.extra = {};
  Engine.LIST = [
    { id: 'fluid', name: 'Ink', tag: 'Real fluid you stir with your cursor', sw: ['#ff4d8d', '#5b6bff', '#18e0c8'] },
    { id: 'ripple', name: 'Lake', tag: 'Touch the water to make ripples', sw: ['#0b2a4d', '#2ee6a0', '#7b5cff'] },
    { id: 'fog', name: 'Fog glass', tag: 'Wipe the misted window clear', sw: ['#0c1a33', '#ffb36b', '#8ccaff'] },
    { id: 'particles', name: 'Swarm', tag: 'Thirty thousand particles follow you', sw: ['#06060c', '#7cc4ff', '#ff7ac6'] },
    { id: 'chrome', name: 'Liquid metal', tag: 'Molten chrome that bends around you', sw: ['#101218', '#cfd8ff', '#7d8aa8'] },
    { id: 'aurora', name: 'Aurora', tag: 'Northern lights that lean toward you', sw: ['#02060f', '#2bff9a', '#a46bff'] },
    { id: 'mesh', name: 'Bloom', tag: 'Soft color fields that drift to your touch', sw: ['#ff9a8b', '#8a7bff', '#5ce1e6'] },
    { id: 'warp', name: 'Warp', tag: 'Steer through the stars, hold to jump', sw: ['#000', '#9ab4ff', '#ff9ad5'] }
  ];
  Engine.ALIVE = { id: 'alive', name: 'Alive', tag: 'Your picture, flowing and touchable', sw: ['#14122a', '#7b5cff', '#ff8fd0'] };
  Engine.STRANDS = { id: 'strands', name: 'Ribbons', tag: 'Your picture as thousands of strings you can strum', sw: ['#05070c', '#9db7dc', '#ff9a3d'] };
  Engine.MEDIA = { id: 'media', name: 'Clip', tag: 'Your video or photo, graded and touchable', sw: ['#1a1a22', '#ffd28a', '#9ab4ff'] };
  window.Aether = Engine;
})();

/* ---------------- simulation wallpapers ---------------- */
(function () {
  const E = window.Aether.extra;

  /* Ink: GPU fluid */
  E.fluid = function (c) {
    const { gl, HF } = c; if (!HF) return null;
    const H = 'precision highp float;varying vec2 uv;';
    const P = {
      splat: c.prog(H + 'uniform sampler2D tgt;uniform float aspect,radius;uniform vec2 point;uniform vec3 color;void main(){vec2 p=uv-point;p.x*=aspect;vec3 s=exp(-dot(p,p)/radius)*color;gl_FragColor=vec4(texture2D(tgt,uv).xyz+s,1.);}'),
      adv: c.prog(H + 'uniform sampler2D vel,src;uniform vec2 tx;uniform float dt,diss;void main(){vec2 q=uv-dt*texture2D(vel,uv).xy*tx;gl_FragColor=texture2D(src,q)/(1.+diss*dt);}'),
      div: c.prog(H + 'uniform sampler2D vel;uniform vec2 tx;void main(){float L=texture2D(vel,uv-vec2(tx.x,0.)).x,R=texture2D(vel,uv+vec2(tx.x,0.)).x,T=texture2D(vel,uv+vec2(0.,tx.y)).y,B=texture2D(vel,uv-vec2(0.,tx.y)).y;vec2 C=texture2D(vel,uv).xy;if(uv.x-tx.x<0.)L=-C.x;if(uv.x+tx.x>1.)R=-C.x;if(uv.y+tx.y>1.)T=-C.y;if(uv.y-tx.y<0.)B=-C.y;gl_FragColor=vec4(.5*(R-L+T-B),0.,0.,1.);}'),
      curl: c.prog(H + 'uniform sampler2D vel;uniform vec2 tx;void main(){float L=texture2D(vel,uv-vec2(tx.x,0.)).y,R=texture2D(vel,uv+vec2(tx.x,0.)).y,T=texture2D(vel,uv+vec2(0.,tx.y)).x,B=texture2D(vel,uv-vec2(0.,tx.y)).x;gl_FragColor=vec4(.5*(R-L-T+B),0.,0.,1.);}'),
      vort: c.prog(H + 'uniform sampler2D vel,cu;uniform vec2 tx;uniform float dt,cs;void main(){float L=texture2D(cu,uv-vec2(tx.x,0.)).x,R=texture2D(cu,uv+vec2(tx.x,0.)).x,T=texture2D(cu,uv+vec2(0.,tx.y)).x,B=texture2D(cu,uv-vec2(0.,tx.y)).x,C=texture2D(cu,uv).x;vec2 f=.5*vec2(abs(T)-abs(B),abs(R)-abs(L));f/=length(f)+1e-4;f*=cs*C;f.y*=-1.;vec2 v=texture2D(vel,uv).xy+f*dt;gl_FragColor=vec4(clamp(v,-1000.,1000.),0.,1.);}'),
      pres: c.prog(H + 'uniform sampler2D pr,dv;uniform vec2 tx;void main(){float L=texture2D(pr,uv-vec2(tx.x,0.)).x,R=texture2D(pr,uv+vec2(tx.x,0.)).x,T=texture2D(pr,uv+vec2(0.,tx.y)).x,B=texture2D(pr,uv-vec2(0.,tx.y)).x;gl_FragColor=vec4((L+R+B+T-texture2D(dv,uv).x)*.25,0.,0.,1.);}'),
      grad: c.prog(H + 'uniform sampler2D pr,vel;uniform vec2 tx;void main(){float L=texture2D(pr,uv-vec2(tx.x,0.)).x,R=texture2D(pr,uv+vec2(tx.x,0.)).x,T=texture2D(pr,uv+vec2(0.,tx.y)).x,B=texture2D(pr,uv-vec2(0.,tx.y)).x;gl_FragColor=vec4(texture2D(vel,uv).xy-.5*vec2(R-L,T-B),0.,1.);}'),
      mul: c.prog(H + 'uniform sampler2D src;uniform float k;void main(){gl_FragColor=texture2D(src,uv)*k;}'),
      show: c.prog(H + 'uniform sampler2D dye;uniform vec2 tx,res;uniform float time;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}void main(){vec3 c=texture2D(dye,uv).rgb;float l=length(texture2D(dye,uv-vec2(tx.x,0.)).rgb),r=length(texture2D(dye,uv+vec2(tx.x,0.)).rgb),t=length(texture2D(dye,uv+vec2(0.,tx.y)).rgb),b=length(texture2D(dye,uv-vec2(0.,tx.y)).rgb);vec3 n=normalize(vec3(l-r,b-t,.35));float d=clamp(dot(n,normalize(vec3(.35,.55,1.))),0.,1.);float sp=pow(max(dot(reflect(-normalize(vec3(.35,.55,1.)),n),vec3(0.,0.,1.)),0.),24.);c=c*(.8+d*.5)+sp*min(length(c),1.)*.45;c=1.-exp(-c*2.2);c+=vec3(.012,.014,.03)*(1.-length(c));c+=(h(uv*res+fract(time)*91.)-.5)*.02;gl_FragColor=vec4(c,1.);}')
    };
    let V, D, DV, CU, PR, sw, sh, aspect;
    const mobile = Math.min(screen.width, screen.height) < 700;
    function alloc() {
      if (V) [V, D, DV, CU, PR].forEach(x => x.free());
      aspect = c.canvas.width / c.canvas.height; const sim = mobile ? 96 : 140, dye = mobile ? 512 : 1024;
      sw = Math.round(aspect >= 1 ? sim * aspect : sim); sh = Math.round(aspect >= 1 ? sim : sim / aspect);
      const dw = Math.round(aspect >= 1 ? dye * aspect : dye), dh = Math.round(aspect >= 1 ? dye : dye / aspect);
      V = c.dfbo(sw, sh, true, true); D = c.dfbo(Math.min(dw, 2048), Math.min(dh, 2048), true, true); DV = c.fbo(sw, sh, true, false); CU = c.fbo(sw, sh, true, false); PR = c.dfbo(sw, sh, true, false);
    }
    alloc();
    if (!V.ok || !D.ok) { [V, D, DV, CU, PR].forEach(x => x.free()); return null; }
    let hueT = Math.random();
    const col = (s) => { const h = (hueT + c.params.hue) % 1, a = .9 * .5, f = n => { const k = (n + h * 12) % 12; return .5 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0) * s, f(8) * s, f(4) * s]; };
    function splat(x, y, dx, dy, color, r) {
      c.use(P.splat, { tgt: V.read, aspect, point: [x, y], color: [dx, dy, 0], radius: r }); c.draw(V.write); V.swap();
      c.use(P.splat, { tgt: D.read, aspect, point: [x, y], color, radius: r }); c.draw(D.write); D.swap();
    }
    let auto = 0, ax = .5, ay = .5, boot = true;
    return {
      resize: alloc,
      destroy() { [V, D, DV, CU, PR].forEach(x => x.free()); },
      frame(dt, t) {
        const tx = [1 / sw, 1 / sh], S = c.params.speed;
        if (boot) { boot = false; for (let i = 0; i < 9; i++) { hueT += .11; const a2 = Math.random() * 6.28; splat(.12 + Math.random() * .76, .15 + Math.random() * .7, Math.cos(a2) * sw * 2.5, Math.sin(a2) * sh * 2.5, col(1.1 * c.params.inten), .003); } }
        hueT += dt * .03;
        const p = c.P;
        if (p.moved) { const dx = (p.x - p.px) / Math.max(dt, 1 / 120), dy = (p.y - p.py) / Math.max(dt, 1 / 120); const sp = Math.hypot(dx, dy);
          if (sp > .01) splat(p.x, p.y, dx * sw * 2.2, dy * sh * 2.2, col(.9 * c.params.inten), .0006 + Math.min(sp, 3) * .0004); }
        p.clicks.forEach(([x, y]) => { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; hueT += .04; splat(x, y, Math.cos(a) * sw * 1.4, Math.sin(a) * sh * 1.4, col(1.2 * c.params.inten), .0016); } });
        auto -= dt; if (c.P.active < .5) { const nx = .5 + Math.sin(t * .37) * .35, ny = .5 + Math.sin(t * .53 + 1) * .3; splat(nx, ny, (nx - ax) / dt * sw * .9, (ny - ay) / dt * sh * .9, col(.22 * c.params.inten), .0012); ax = nx; ay = ny; }
        if (auto < 0) { auto = 2.2 + Math.random() * 2; const x = Math.random(), y = Math.random(), a = Math.random() * 6.28; hueT += .13; splat(x, y, Math.cos(a) * sw * 3, Math.sin(a) * sh * 3, col(1.0 * c.params.inten), .0022); }
        const d = dt * S;
        c.use(P.curl, { vel: V.read, tx }); c.draw(CU);
        c.use(P.vort, { vel: V.read, cu: CU, tx, dt: d, cs: 22 }); c.draw(V.write); V.swap();
        c.use(P.div, { vel: V.read, tx }); c.draw(DV);
        c.use(P.mul, { src: PR.read, k: .8 }); c.draw(PR.write); PR.swap();
        for (let i = 0; i < 18; i++) { c.use(P.pres, { pr: PR.read, dv: DV, tx }); c.draw(PR.write); PR.swap(); }
        c.use(P.grad, { pr: PR.read, vel: V.read, tx }); c.draw(V.write); V.swap();
        c.use(P.adv, { vel: V.read, src: V.read, tx, dt: d, diss: .15 }); c.draw(V.write); V.swap();
        c.use(P.adv, { vel: V.read, src: D.read, tx, dt: d, diss: .3 }); c.draw(D.write); D.swap();
        c.use(P.show, { dye: D.read, tx: [1 / D.w, 1 / D.h], res: [c.canvas.width, c.canvas.height], time: t }); c.draw(null);
      }
    };
  };

  /* Lake: heightfield water over a photo */
  E.ripple = function (c) {
    const { gl, HF } = c; if (!HF) return null;
    const H = 'precision highp float;varying vec2 uv;';
    const upd = c.prog(H + 'uniform sampler2D st;uniform vec2 tx;uniform vec4 drops[4];uniform float aspect;void main(){vec4 s=texture2D(st,uv);float avg=(texture2D(st,uv-vec2(tx.x,0.)).r+texture2D(st,uv+vec2(tx.x,0.)).r+texture2D(st,uv-vec2(0.,tx.y)).r+texture2D(st,uv+vec2(0.,tx.y)).r)*.25;s.g+=(avg-s.r)*2.;s.g*=.986;s.r+=s.g;for(int i=0;i<4;i++){vec4 d=drops[i];if(d.z>0.){float l=length((uv-d.xy)*vec2(aspect,1.));if(l<d.z){s.r-=d.w*(.5+.5*cos(3.14159*l/d.z));}}}gl_FragColor=vec4(s.r,s.g,0.,1.);}');
    const show = c.prog(c.HEAD + 'uniform sampler2D st,img;uniform vec2 tx;uniform float ia,has;vec2 cover(vec2 u){float ar=AR();vec2 s=ar>ia?vec2(1.,ia/ar):vec2(ar/ia,1.);return (u-.5)*s+.5;}void main(){float h=texture2D(st,uv).r;float hx=texture2D(st,uv+vec2(tx.x,0.)).r-texture2D(st,uv-vec2(tx.x,0.)).r,hy=texture2D(st,uv+vec2(0.,tx.y)).r-texture2D(st,uv-vec2(0.,tx.y)).r;vec3 n=normalize(vec3(-hx*28.,-hy*28.,1.));vec2 u=cover(uv)+n.xy*.05+(mouse.xy-.5)*vec2(-.01,.008);vec3 col=has>.5?texture2D(img,u).rgb:mix(vec3(.02,.06,.12),vec3(.1,.3,.5),u.y);vec3 L=normalize(vec3(-.4,.6,.7));float sp=pow(max(dot(reflect(-L,n),vec3(0.,0.,1.)),0.),80.);col+=sp*.9+max(h,0.)*.12*vec3(.8,.95,1.);col=hrot(col,hue*6.2831);col*=1.-dot(uv-.5,uv-.5)*.6;gl_FragColor=vec4(col,1.);}');
    let S, w, h, img = null, ia = 16 / 9, aspect;
    function alloc() { if (S) S.free(); aspect = c.canvas.width / c.canvas.height; const base = Math.min(screen.width, screen.height) < 700 ? 300 : 480; w = Math.round(aspect >= 1 ? base * aspect : base); h = Math.round(aspect >= 1 ? base : base / aspect); S = c.dfbo(w, h, true, true); }
    alloc(); if (!S.ok) { S.free(); return null; }
    const med = c.getMedia('aurora.webp');
    let rain = 0; const q = [];
    return {
      resize: alloc, destroy() { S.free(); med.free(); },
      frame(dt, t) {
        med.update(); img = med.tex; ia = med.ia;
        const p = c.P;
        if (p.moved) { const d = Math.hypot(p.x - p.px, p.y - p.py); if (d > .0005) q.push([p.x, p.y, .018, Math.min(.06, .012 + d * 1.2)]); }
        p.clicks.forEach(([x, y]) => q.push([x, y, .05, .5]));
        rain -= dt; if (rain < 0) { rain = .08 + Math.random() * .35; q.push([Math.random(), Math.random(), .006 + Math.random() * .01, .12 + Math.random() * .2]); }
        if (p.active < .5 && Math.random() < dt * 1.5) q.push([p.sx, p.sy, .02, .08]);
        for (let it = 0; it < 2; it++) {
          const arr = new Float32Array(16); for (let i = 0; i < 4 && q.length; i++) arr.set(q.shift(), i * 4);
          c.use(upd, { st: S.read, tx: [1 / w, 1 / h], drops: arr, aspect }); c.draw(S.write); S.swap();
        }
        if (q.length > 12) q.length = 12;
        const u = c.uni(); u.st = S.read; u.tx = [1 / w, 1 / h]; u.ia = ia; u.has = img ? 1 : 0; if (img) u.img = img;
        c.use(show, u); c.draw(null);
      }
    };
  };

  /* Fog glass: wipe a misted window */
  E.fog = function (c) {
    const { gl } = c;
    const H = 'precision highp float;varying vec2 uv;';
    const upd = c.prog(H + 'uniform sampler2D m;uniform vec4 seg[8];uniform float rad[8];uniform float aspect,dec;float sd(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-6),0.,1.);return length(pa-ba*h);}void main(){float v=texture2D(m,uv).r-dec;vec2 p=uv*vec2(aspect,1.);for(int i=0;i<8;i++){vec4 s=seg[i];if(rad[i]>0.){float d=sd(p,s.xy*vec2(aspect,1.),s.zw*vec2(aspect,1.));v=max(v,1.-smoothstep(rad[i]*.55,rad[i],d));}}gl_FragColor=vec4(clamp(v,0.,1.),0.,0.,1.);}');
    const show = c.prog(c.HEAD + 'uniform sampler2D m,img;uniform float ia,has;vec2 cover(vec2 u){float ar=AR();vec2 s=ar>ia?vec2(1.,ia/ar):vec2(ar/ia,1.);return (u-.5)*s+.5;}vec3 smp(vec2 u){return has>.5?texture2D(img,u).rgb:mix(vec3(.05,.07,.12),vec3(.9,.6,.4),u.y);}void main(){vec2 u=cover(uv)+(mouse.xy-.5)*vec2(-.012,.008);vec3 sharp=smp(u);vec3 b=vec3(0.);for(int i=0;i<12;i++){float a=float(i)*.5236;float r=.011+.006*mod(float(i),2.);b+=smp(u+vec2(cos(a),sin(a))*r);}b/=12.;float fr=n2(uv*vec2(AR(),1.)*90.);vec3 fog=b*.62+vec3(.07,.08,.1)+(fr-.5)*.03;float mv=texture2D(m,uv).r;float e=(n2(uv*vec2(AR(),1.)*55.)-.5)*.3;float k=smoothstep(.35,.65,mv+e);float rim=k*(1.-k)*4.;vec3 col=mix(fog,sharp*1.05,k);col-=rim*.06;col+=rim*pow(fr,6.)*.6;vec2 g=uv*vec2(AR(),1.)*36.;vec2 id=floor(g),f=fract(g)-.5;float r=h21(id);vec2 cc=(vec2(h21(id+1.3),h21(id+2.7))-.5)*.6;float rr=.08+.12*h21(id+4.);float dd=length(f-cc);float drop=(1.-smoothstep(rr*.6,rr,dd))*step(.72,r)*(1.-k);col=mix(col,smp(u-(f-cc)*.03)*1.1,drop*.85);col+=drop*smoothstep(.0,rr,dd)*.04;col=hrot(col,hue*6.2831);col*=1.-dot(uv-.5,uv-.5)*.7;gl_FragColor=vec4(col,1.);}');
    let M, img = null, ia = 16 / 9, aspect;
    function alloc() { if (M) M.free(); aspect = c.canvas.width / c.canvas.height; const b = 360; M = c.dfbo(Math.round(aspect >= 1 ? b * aspect : b), Math.round(aspect >= 1 ? b : b / aspect), false, true); }
    alloc();
    const med = c.getMedia('city.webp');
    const drips = [];
    return {
      resize: alloc, destroy() { M.free(); med.free(); },
      frame(dt, t) {
        med.update(); img = med.tex; ia = med.ia;
        const p = c.P, seg = new Float32Array(32), rad = new Float32Array(8); let n = 0;
        if (p.moved && n < 8) { seg.set([p.px, p.py, p.x, p.y], n * 4); rad[n++] = .06; }
        p.clicks.forEach(([x, y]) => { if (n < 8) { seg.set([x, y, x, y + .001], n * 4); rad[n++] = .07; } });
        if (Math.random() < dt * .6 && drips.length < 6) drips.push({ x: Math.random(), y: 1.02, v: .02 + Math.random() * .05, r: .006 + Math.random() * .006 });
        p.clicks.forEach(([x, y]) => drips.push({ x, y: y - .06, v: .05, r: .01 }));
        for (let i = drips.length - 1; i >= 0; i--) { const d = drips[i]; const y0 = d.y; d.y -= d.v * dt * (1 + Math.sin(t * 3 + d.x * 40) * .5); d.x += Math.sin(t * 2 + d.y * 30) * .0004;
          if (n < 8) { seg.set([d.x, y0, d.x, d.y], n * 4); rad[n++] = d.r; } if (d.y < -.05) drips.splice(i, 1); }
        if (p.active < .5) { const a = t * .5; const x = .5 + Math.sin(a) * .25, y = .5 + Math.sin(a * 1.3) * .2; if (n < 8 && Math.sin(t * .2) > .7) { seg.set([P0x, P0y, x, y], n * 4); rad[n++] = .035; } P0x = x; P0y = y; }
        c.use(upd, { m: M.read, seg, rad, aspect, dec: dt * .012 }); c.draw(M.write); M.swap();
        const u = c.uni(); u.m = M.read; u.ia = ia; u.has = img ? 1 : 0; if (img) u.img = img; c.use(show, u); c.draw(null);
      }
    };
  };
  let P0x = .5, P0y = .5;


  /* Clip: your own video or photo with live grading and a touch layer */
  E.media = function (c) {
    const { gl } = c;
    const show = c.prog(c.HEAD + 'uniform sampler2D img;uniform float ia,has,bright,contr,sat,blur,grain,vig;vec2 cover(vec2 u){float ar=AR();vec2 s=ar>ia?vec2(1.,ia/ar):vec2(ar/ia,1.);return (u-.5)*s+.5;}vec3 smp(vec2 u){return has>.5?texture2D(img,u).rgb:mix(vec3(.05,.06,.1),vec3(.4,.3,.6),u.y);}void main(){vec2 m=(mouse.xy-.5);vec2 u=(cover(uv)-.5)*(1.-.02*mouse.z)+.5-m*vec2(.012,.008)*mouse.z;float d=length(uv-mouse.xy);u+=(uv-mouse.xy)*pulse*.06*exp(-d*d*20.);vec3 col=smp(u);if(blur>.001){vec3 b=col;for(int i=0;i<10;i++){float a=float(i)*.628;b+=smp(u+vec2(cos(a),sin(a))*blur*.012);}col=b/11.;}col=(col-.5)*contr+.5+bright;float l=dot(col,vec3(.299,.587,.114));col=mix(vec3(l),col,sat);col=hrot(col,hue*6.2831);col*=1.-dot(uv-.5,uv-.5)*vig*2.;col+=(h21(uv*res+fract(time)*91.)-.5)*grain*.12;gl_FragColor=vec4(clamp(col,0.,1.),1.);}');
    const med = c.getMedia('city.webp');
    return { destroy() { med.free(); }, frame() { med.update(); const u = c.uni(); const pr = c.params; Object.assign(u, { img: med.tex || undefined, ia: med.ia, has: med.tex ? 1 : 0, bright: pr.bright, contr: pr.contr, sat: pr.sat, blur: pr.blur, grain: pr.grain, vig: pr.vig }); if (!med.tex) delete u.img; c.use(show, u); c.draw(null); } };
  };

  /* Alive: a still picture that flows like silk, catches light and bends around the cursor */
  E.alive = function (c) {
    const upd = c.HF ? c.prog('precision highp float;varying vec2 uv;uniform sampler2D T;uniform vec4 seg;uniform vec2 f;uniform float ar,dt,on;void main(){vec2 v=texture2D(T,uv).xy;v=texture2D(T,uv-v*dt*.55).xy*exp(-dt*1.5);vec2 a=vec2(ar,1.),p=uv*a,s=seg.xy*a,b=seg.zw*a-s;float h=clamp(dot(p-s,b)/max(dot(b,b),1e-6),0.,1.);float d=length(p-s-b*h);v+=f*exp(-d*d*42.)*on;gl_FragColor=vec4(clamp(v,-1.,1.),0.,1.);}') : null;
    const show = c.prog(c.HEAD + `uniform sampler2D img,T;uniform float ia,has,trail,bright,contr,sat,blur,grain,vig;
vec2 cover(vec2 u){float ar=AR();vec2 s=ar>ia?vec2(1.,ia/ar):vec2(ar/ia,1.);return (u-.5)*s*.90+.5;}
vec3 smp(vec2 u){vec3 c=has>.5?texture2D(img,u).rgb:mix(vec3(.05,.04,.12),vec3(.45,.3,.75),u.y);return c;}
float H(vec2 p,float t){float a=sin(p.x*2.3+t*.55+sin(p.y*1.9-t*.32)*1.3),b=sin(p.y*3.1-t*.42+sin(p.x*1.6+t*.27)*1.5),d=sin((p.x+p.y)*4.3+t*.65);return a*.5+b*.36+d*.14;}
void main(){vec2 as=vec2(AR(),1.),p=(uv-.5)*as,m=(mouse.xy-.5)*as,q=p-m;float t=time*speed,r=length(q)+1e-4;
 vec2 v=trail>.5?texture2D(T,uv).xy:vec2(0.);float e=.02,h=H(p,t);vec2 g=vec2(H(p+vec2(e,0.),t)-h,H(p+vec2(0.,e),t)-h)/e;
 float lift=exp(-r*r*8.)*mouse.z,rr=r-(1.-pulse)*1.15,ring=sin(rr*34.)*exp(-rr*rr*70.)*pulse;vec2 n=q/r;
 vec2 o=g*.0085*inten-v*.085-n*lift*r*.22+n*ring*.028;o/=as;
 vec2 u=cover(uv+o);float ca=.0016+.02*length(v)+abs(ring)*.006;vec2 k=(n*ca)/as;
 vec3 col=vec3(smp(u+k).r,smp(u).g,smp(u-k).b);
 if(blur>.001){vec3 b=col;for(int i=0;i<10;i++){float a=float(i)*.628;b+=smp(u+vec2(cos(a),sin(a))*blur*.012);}col=b/11.;}
 vec2 G=g*.30*inten+v*2.2+n*(ring*2.4-lift*r*3.);float li=dot(normalize(vec3(-G,1.)),normalize(vec3(-.45,.65,.75)))-.68;
 float lum=dot(col,vec3(.299,.587,.114));col*=1.+max(li,li*.45)*.95;col+=col*pow(max(li+.30,0.),4.)*1.4;col+=col*lift*.42+col*abs(ring)*.8;
 col=(col-.5)*contr+.5+bright;lum=dot(col,vec3(.299,.587,.114));col=mix(vec3(lum),col,sat);col=hrot(col,hue*6.2831);col*=1.-dot(uv-.5,uv-.5)*vig*1.2;
 col+=(h21(uv*res+fract(time)*91.)-.5)*grain*.06*smoothstep(0.,.08,lum);gl_FragColor=vec4(clamp(col,0.,1.),1.);}`);
    let T = null, ix = .5, iy = .5;
    const alloc = () => { if (!upd) return; if (T) T.free(); const a = c.canvas.width / c.canvas.height; T = c.dfbo(Math.max(64, Math.round(180 * a)), 180, true, true); if (!T.ok) { T.free(); T = null; } };
    alloc();
    const med = c.getMedia('aurora.webp');
    return {
      resize: alloc, destroy() { if (T) T.free(); med.free(); },
      frame(dt, t) {
        med.update(); const P = c.P, pr = c.params;
        if (T) {
          let x0 = P.px, y0 = P.py, x1 = P.x, y1 = P.y, on = P.moved ? 1 : 0;
          /* Left alone, an unseen hand brushes over it now and then. */
          if (P.active < .3) { const s = t * .35; x1 = .5 + Math.sin(s * 1.3) * .36; y1 = .5 + Math.sin(s * 1.9 + 1) * .3; x0 = ix; y0 = iy; on = Math.abs(x1 - x0) + Math.abs(y1 - y0) < .1 ? .45 : 0; ix = x1; iy = y1; }
          const lim = v => Math.max(-.35, Math.min(.35, v * 5));
          c.use(upd, { T: T.read, seg: [x0, y0, x1, y1], f: [lim(x1 - x0), lim(y1 - y0)], ar: c.canvas.width / c.canvas.height, dt, on }); c.draw(T.write); T.swap();
        }
        const u = c.uni(); Object.assign(u, { ia: med.ia, has: med.tex ? 1 : 0, trail: T ? 1 : 0, bright: pr.bright, contr: pr.contr, sat: pr.sat, blur: pr.blur, grain: pr.grain, vig: pr.vig });
        if (med.tex) u.img = med.tex; if (T) u.T = T.read; c.use(show, u); c.draw(null);
      }
    };
  };

  /* Ribbons: every thin column of the picture is a string. Light runs along them, a finger parts them, and they ring after. */
  E.strands = function (c) {
    const upd = c.HF ? c.prog('precision highp float;varying vec2 uv;uniform sampler2D T;uniform vec4 seg;uniform vec2 f;uniform float ar,dt,on;void main(){vec4 v=texture2D(T,uv);vec4 n=(texture2D(T,uv+vec2(0.,.012))+texture2D(T,uv-vec2(0.,.012)))*.5;v=mix(v,n,.35);v.x*=exp(-dt*2.6);v.y*=exp(-dt*1.1);vec2 a=vec2(ar,1.),p=uv*a,s=seg.xy*a,b=seg.zw*a-s;float h=clamp(dot(p-s,b)/max(dot(b,b),1e-6),0.,1.);vec2 d=p-s-b*h;float k=exp(-d.x*d.x*150.-d.y*d.y*26.);v.x+=(f.x*.9+clamp(d.x*9.,-1.,1.)*length(f)*.35)*k*on;v.y=max(v.y,k*on*min(1.,length(f)*5.+.12));gl_FragColor=vec4(clamp(v.x,-1.,1.),clamp(v.y,0.,1.),0.,1.);}') : null;
    const show = c.prog(c.HEAD + `uniform sampler2D img,T;uniform float ia,has,trail,bright,contr,sat,blur,grain,vig,age;uniform vec4 taps[4];
vec2 cover(vec2 u){float ar=AR();vec2 s=ar>ia?vec2(1.,ia/ar):vec2(ar/ia,1.);return (u-.5)*s*.985+.5;}
vec3 smp(vec2 u){return has>.5?texture2D(img,clamp(u,.001,.999)).rgb:vec3(.35,.45,.6)*(.2+.8*n2(vec2(u.x*260.,u.y*.6)))*smoothstep(0.,1.,u.y);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h21(vec2(i,3.7)),h21(vec2(i+1.,3.7)),f);}
void main(){vec2 as=vec2(AR(),1.),p=uv*as,m=mouse.xy*as,q=p-m;float t=time*speed;
 vec2 v=trail>.5?texture2D(T,uv).xy:vec2(0.);
 float X=uv.x*as.x,fine=n1(X*150.)-.5,mid=n1(X*34.+9.)-.5;
 /* slow sway, each group of strings with its own rhythm */
 float sway=sin(uv.y*2.4+t*.75+X*2.2)*.0030+sin(uv.y*4.1-t*.95+X*4.)*.0011;
 /* a finger parts the strings, then they ring */
 float near=exp(-q.x*q.x*95.-q.y*q.y*6.)*mouse.z;
 float ring=sin(uv.y*9.+t)*sin(time*13.+X*3.)*v.y;
 float dx=sway*inten-v.x*.10-q.x*near*.62+ring*.0055;
 float lit=0.;
 for(int i=0;i<4;i++){float a=taps[i].z;if(a<0.)continue;float ddx=(uv.x-taps[i].x)*as.x,ddy=sqrt((uv.y-taps[i].y)*(uv.y-taps[i].y)+.004)-.063,fr=a*1.15;float col_=exp(-ddx*ddx*(90./(1.+a*7.)))*exp(-a*1.5);
  dx+=sin(ddy*24.-a*26.)*exp(-pow((ddy-fr)*4.5,2.))*col_*.0055;lit+=exp(-pow((ddy-fr)*(ddy>fr?26.:7.),2.))*col_*1.5;}
 vec2 u=cover(uv+vec2(dx/as.x,0.));float ca=(.0002+abs(v.x)*.0012+v.y*.0003)/as.x;
 vec3 col=vec3(smp(u+vec2(ca,0.)).r,smp(u).g,smp(u-vec2(ca,0.)).b);
 if(blur>.001){vec3 b=col;for(int i=0;i<10;i++){float a=float(i)*.628;b+=smp(u+vec2(cos(a),sin(a))*blur*.012);}col=b/11.;}
 float lum=dot(col,vec3(.299,.587,.114)),mask=smoothstep(.012,.075,lum);
 /* light running along the strings, following the bent picture so it stays on its own string */
 float sx=u.x*as.x,s1=n1(sx*210.),s2=n1(sx*64.+40.);float dir=s2>.5?1.:-1.;
 float w=n2(vec2(sx*170.,u.y*1.1+t*(.05+.07*s1)+s1*20.));
 /* Slow light: broad glows travel along the strings, so parts of the picture come up while others sink into the dark. */
 float g1=n1(sx*3.1+2.),g2=n1(sx*9.+30.);
 float la=.5+.5*sin(u.y*3.4+t*1.05+g1*7.5+s2*1.1),lb=.5+.5*sin(u.y*2.1+t*.62-g2*5.+sx*2.4+2.);
 float glow=smoothstep(.22,.92,la*.62+lb*.50)*(.80+.40*w);
 /* The picture itself never fades out. Only the light on top of it moves. */
 float amt=clamp(inten,0.,1.4),peak=smoothstep(.45,1.,glow);
 col*=mix(1.,mix(.80,1.06,glow),min(amt,1.));
 col+=(1.-clamp(col,0.,1.))*(col*1.15+vec3(.030,.042,.062)*mask*(.4+.6*w))*peak*amt;
 /* Thin streaks: single strings catch the light and carry it down. */
 float k1=floor(sx*170.),kr=h21(vec2(k1,5.)),kc=t*(.13+.12*kr)+kr*19.,kp=fract(kc),kg=step(.72,h21(vec2(k1,floor(kc)+3.)));
 float ky=u.y-(1.6-kp*2.3),ks=smoothstep(.60,0.,ky)*smoothstep(-.03,.03,ky)*smoothstep(.5,.15,abs(fract(sx*170.)-.5));
 col+=(1.-clamp(col,0.,1.))*ks*kg*mask*vec3(.70,.84,1.)*.60*amt;
 /* now and then a spark of color slides down a string */
 float id=floor(sx*230.),r=h21(vec2(id,11.)),cyc=t*(.085+.085*r)+r*37.,ph=fract(cyc),go=step(.95,h21(vec2(id,floor(cyc))));
 float sy=1.25-ph*1.9,ly=u.y-sy;float tail=smoothstep(.62,0.,ly)*smoothstep(-.03,.03,ly);float th=smoothstep(.5,.12,abs(fract(sx*230.)-.5));
 float x=clamp(ly/.62,0.,1.);vec3 sc=mix(mix(vec3(1.,.16,.05),vec3(1.,.70,.22),smoothstep(0.,.32,x)),mix(vec3(.95,.97,1.),vec3(.22,.55,1.),smoothstep(.55,1.,x)),smoothstep(.28,.62,x));
 col=mix(col,sc*1.1,clamp(tail*th*go*mask*(.85+.5*v.y)*inten,0.,1.));
 /* glow: the touched strings light up along their length */
 float band=exp(-q.x*q.x*150.)*exp(-abs(q.y)*2.1)*mouse.z;float en=min(band*.95+v.y*.85+lit,1.6);
 vec3 warm=mix(vec3(.62,.80,1.),vec3(1.,.72,.38),smoothstep(-.35,.45,fine+mid));
 col+=(1.-clamp(col,0.,1.))*(col*en*1.25+warm*en*mask*(.03+.13*w));
 /* Opening: light pours down the strings and draws the picture out of the dark. */
 if(age<5.){float fr=age*.62-(1.-u.y)*1.0-s1*.42-g1*.35,on=smoothstep(0.,.22,fr);col*=on;col+=mask*vec3(.80,.90,1.)*exp(-abs(fr-.05)*16.)*(1.-smoothstep(3.6,5.,age))*(.35+.65*s1);}
 col=(col-.5)*contr+.5+bright;lum=dot(col,vec3(.299,.587,.114));col=mix(vec3(lum),col,sat);col=hrot(col,hue*6.2831);col*=1.-dot(uv-.5,uv-.5)*vig*.35;
 col+=(h21(uv*res+fract(time)*91.)-.5)*grain*.05*mask;gl_FragColor=vec4(clamp(col,0.,1.),1.);}`);
    let T = null, ix = .5, iy = .5, n = 0, strum = 6, age = 0; const taps = new Float32Array(16).fill(-1);
    const alloc = () => { if (!upd) return; if (T) T.free(); const a = c.canvas.width / c.canvas.height; T = c.dfbo(Math.max(96, Math.round(300 * a)), 160, true, true); if (!T.ok) { T.free(); T = null; } };
    alloc();
    const tap = (x, y) => { taps.set([x, y, 0, 0], n * 4); n = (n + 1) % 4; };
    const med = c.getMedia('aurora.webp');
    return {
      resize: alloc, destroy() { if (T) T.free(); med.free(); },
      frame(dt, t) {
        med.update(); const P = c.P, pr = c.params;
        for (let i = 0; i < 4; i++) if (taps[i * 4 + 2] >= 0) { taps[i * 4 + 2] += dt; if (taps[i * 4 + 2] > 3.2) taps[i * 4 + 2] = -1; }
        P.clicks.forEach(([x, y]) => tap(x, y));
        if (med.tex) age += dt;
        /* Left alone, it strums itself softly. */
        if (P.active < .3 && t > strum) { tap(.08 + Math.random() * .84, .25 + Math.random() * .5); strum = t + 4 + Math.random() * 4; }
        if (T) {
          let x0 = P.px, y0 = P.py, x1 = P.x, y1 = P.y, on = P.moved ? 1 : 0;
          if (P.active < .3) { const s = t * .22; x1 = .5 + Math.sin(s * 1.3) * .44; y1 = .5 + Math.sin(s * 1.9 + 1) * .3; x0 = ix; y0 = iy; on = Math.abs(x1 - x0) + Math.abs(y1 - y0) < .1 ? .5 : 0; ix = x1; iy = y1; }
          const lim = v => Math.max(-.4, Math.min(.4, v * 6));
          c.use(upd, { T: T.read, seg: [x0, y0, x1, y1], f: [lim(x1 - x0), lim(y1 - y0)], ar: c.canvas.width / c.canvas.height, dt, on }); c.draw(T.write); T.swap();
        }
        const u = c.uni(); Object.assign(u, { taps, age, ia: med.ia, has: med.tex ? 1 : 0, trail: T ? 1 : 0, bright: pr.bright, contr: pr.contr, sat: pr.sat, blur: pr.blur, grain: pr.grain, vig: pr.vig });
        if (med.tex) u.img = med.tex; if (T) u.T = T.read; c.use(show, u); c.draw(null);
      }
    };
  };

  /* Swarm: CPU particles with glowing trails */
  E.particles = function (c) {
    const { gl } = c;
    const N = Math.min(screen.width, screen.height) < 700 ? 14000 : 32000;
    const vs = 'attribute vec3 a;uniform float ps;varying float v;void main(){v=a.z;gl_Position=vec4(a.xy*2.-1.,0.,1.);gl_PointSize=ps;}';
    const pp = c.prog('precision highp float;varying float v;uniform vec3 c1,c2;void main(){vec2 d=gl_PointCoord-.5;float a=1.-smoothstep(.1,.5,length(d));gl_FragColor=vec4(mix(c1,c2,clamp(v,0.,1.))*a*.65,1.);}', vs);
    const fade = c.prog('precision highp float;varying vec2 uv;uniform float k;void main(){gl_FragColor=vec4(0.,0.,0.,k);}');
    const show = c.prog(c.HEAD + 'uniform sampler2D tr;void main(){vec3 col=texture2D(tr,uv).rgb;col=1.-exp(-col*1.3);col+=vec3(.008,.01,.02);col*=1.-dot(uv-.5,uv-.5)*.6;gl_FragColor=vec4(col,1.);}');
    let T, aspect;
    const pos = new Float32Array(N * 3), vel = new Float32Array(N * 2);
    function alloc() { if (T) T.free(); aspect = c.canvas.width / c.canvas.height; T = c.fbo(c.canvas.width, c.canvas.height, !!c.HF, true); }
    alloc();
    for (let i = 0; i < N; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * .4; pos[i * 3] = .5 + Math.cos(a) * r / aspect; pos[i * 3 + 1] = .5 + Math.sin(a) * r; }
    const buf = gl.createBuffer();
    const hsl = (h, s, l) => { const a = s * Math.min(l, 1 - l); const f = n => { const k = (n + h * 12) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; };
    return {
      resize: alloc, destroy() { T.free(); gl.deleteBuffer(buf); },
      frame(dt, t) {
        const p = c.P, S = c.params.speed, ax = p.sx * aspect, ay = p.sy;
        const bx = (.5 + Math.sin(t * .23 + 2) * .3) * aspect, by = .5 + Math.cos(t * .31) * .3;
        const act = p.active, boom = p.clicks.length ? p.clicks[0] : null, hold = p.down ? 1 : 0;
        const G = (.045 + hold * .07) * S, sw = .55, fr = Math.pow(.18, dt);
        for (let i = 0; i < N; i++) {
          const j = i * 3, k = i * 2; let x = pos[j] * aspect, y = pos[j + 1];
          let dx = ax - x, dy = ay - y, d2 = dx * dx + dy * dy + .0025, f = G / d2;
          let fx = dx * f - dy * f * sw, fy = dy * f + dx * f * sw;
          if (act < .9) { const ex = bx - x, ey = by - y, e2 = ex * ex + ey * ey + .004, g = G * .8 * (1 - act) / e2; fx += ex * g + ey * g * sw * ((i & 1) ? 1 : -1); fy += ey * g - ex * g * sw * ((i & 1) ? 1 : -1); }
          if (boom) { const ox = x - boom[0] * aspect, oy = y - boom[1]; const od = Math.sqrt(ox * ox + oy * oy) + .03; const imp = .9 / od; vel[k] += ox / od * imp; vel[k + 1] += oy / od * imp; }
          vel[k] = (vel[k] + fx * dt) * fr; vel[k + 1] = (vel[k + 1] + fy * dt) * fr;
          x += vel[k] * dt; y += vel[k + 1] * dt;
          if (x < 0) { x = 0; vel[k] *= -.5; } if (x > aspect) { x = aspect; vel[k] *= -.5; } if (y < 0) { y = 0; vel[k + 1] *= -.5; } if (y > 1) { y = 1; vel[k + 1] *= -.5; }
          pos[j] = x / aspect; pos[j + 1] = y; pos[j + 2] = Math.min(1, Math.hypot(vel[k], vel[k + 1]) * .9);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.fb); gl.viewport(0, 0, T.w, T.h);
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        c.use(fade, { k: Math.min(1, dt * 9) }); c.draw(T);
        gl.blendFunc(gl.ONE, gl.ONE);
        const h = (.58 + c.params.hue + Math.sin(t * .05) * .06) % 1;
        c.use(pp, { ps: Math.max(2, c.canvas.width / 800), c1: hsl(h, .85, .55), c2: hsl((h + .35) % 1, .9, .7) });
        gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.POINTS, 0, N); gl.disable(gl.BLEND);
        c.use(show, Object.assign(c.uni(), { tr: T })); c.draw(null);
      }
    };
  };
})();
