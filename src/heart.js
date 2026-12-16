import { anatomy } from './anatomy.js';
import { translations } from './words.js';

const vertex = `
attribute vec3 point,normal;
attribute vec2 uv;
attribute vec4 layer;
attribute float radius;
uniform vec4 view;
uniform vec4 pulse;
uniform vec2 scale;
varying vec3 n;
varying vec2 tex;
varying vec4 info;
varying float depth;
vec3 orbit(vec3 v){
 float a=v.x*view.x+v.z*view.y;
 float z=v.z*view.x-v.x*view.y;
 return vec3(a,v.y*view.z-z*view.w,z*view.z+v.y*view.w);
}
void main(){
 vec3 p=point;
 float t=layer.y;
 if(layer.x<.5){
   float q=pulse.y*(.045+.043*t);
   float twist=q*t*1.7;
   p.xz=mat2(1.,-twist,twist,1.)*p.xz*(1.-q);
   p.y-=pulse.y*t*17.;
 }else if(layer.x<1.5){
   p.xz*=1.-.052*pulse.x;
   p.y+=5.*pulse.x;
 }else{
   float amount=layer.x>2.5?pulse.z:pulse.y*.52;
   p+=normal*amount*radius*.077;
   p.y-=amount*3.3;
 }
 p=orbit(p);
 float k=1.-p.z/1880.;
 gl_Position=vec4(p.xy*scale,-p.z*.002,k);
 n=orbit(normal);tex=uv;info=layer;depth=p.z;
}
`;
const fragment = `
precision highp float;
varying vec3 n;
varying vec2 tex;
varying vec4 info;
varying float depth;
uniform vec4 pulse;
uniform float heat;
uniform sampler2D type;
void main(){
 vec3 N=normalize(n);
 float face=N.z;
 float edge=smoothstep(.29,.98,info.w);
 if(face<-.015){
   gl_FragColor=vec4(mix(vec3(.072,.002,.035),vec3(.95,.2,.55),edge),1.);
   return;
 }
 vec3 mark=texture2D(type,tex,-.45).rgb;
 float t=pulse.w;
 float rim=pow(1.-max(face,0.),3.);
 float vessel=step(1.5,info.x);
 float sun=max(dot(N,normalize(vec3(-.6,-.61,.64))),0.);
 float spec=pow(max(dot(N,normalize(vec3(.55*sin(t*.59)-.25,-.36,.88))),0.),12.);
 float second=pow(max(dot(N,normalize(vec3(.82,.25,.39))),0.),6.);
 float shadow=clamp(.64+depth*.0028,0.27,1.)*(1.-info.z*.72);
 float shimmer=.06*sin(t*2.+info.y*10.);
 float power=clamp(.105+.72*sun+spec*.55+second*.46+vessel*.18+shimmer,0.,1.5)*shadow;
 float beat=pulse.y*.18+heat*.055;
 float text=pow(mark.r,.81);
 vec3 base=vec3(.055,.001,.025)+vec3(.42,.016,.175)*power*power;
 vec3 bright=mix(vec3(.53,.013,.225),vec3(1.56,.19,.65),min(power*1.5,1.));
 bright=mix(bright,vec3(1.5,1.02,1.19),smoothstep(.57,1.4,power+beat));
 vec3 color=base*(.70+beat)+bright*text;
 color+=vec3(.98,.055,.45)*(rim*.95+spec*.16+second*.09+beat*.32);
 color+=vec3(1.,.43,.67)*(pow(rim,4.)*.67+edge+mark.b*(.54+.4*sin(1000.*tex.x+4.*t)));
 color+=vec3(1.1,.16,.49)*mark.g*(1.+.4*sin(30.*info.y+t*4.));
 float wave=exp(-85.*pow(abs(info.y-(1.05-pulse.y)),2.));
 color+=vec3(.4,.58,.59)*pow(mark.g,4.)+vec3(1.,.65,.77)*mark.g*wave;
 gl_FragColor=vec4(color,1.);
}
`;
export function buildHeart(canvas, atlas) {
  const { vertices, indices, anchors, samples } = anatomy();
  const gl = atlas && canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!gl) return fallback(canvas, samples, anchors);
  if (gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096) {
    const small = document.createElement('canvas');
    small.width = small.height = 2048;
    small.getContext('2d').drawImage(atlas, 0, 0, 2048, 2048);
    atlas = small;
  }
  const program = gl.createProgram();
  function attach(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  attach(gl.VERTEX_SHADER, vertex);
  attach(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
  gl.generateMipmap(gl.TEXTURE_2D);

  gl.enable(gl.DEPTH_TEST);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  let offset = 0;
  for (const [name, size] of Object.entries({ point: 3, normal: 3, uv: 2, layer: 4, radius: 1 })) {
    const id = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(id);
    gl.vertexAttribPointer(id, size, gl.FLOAT, false, 52, offset);
    offset += 4 * size;
  }
  const uniform = (name) => gl.getUniformLocation(program, name);
  const view = uniform('view'),
    pulse = uniform('pulse'),
    scale = uniform('scale'),
    heat = uniform('heat');
  return {
    anchors,
    draw(state) {
      const { yaw, pitch, atrial, beat, eject, time, combo } = state;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(scale, 2 / 540, -2 / 720);
      gl.uniform4f(view, Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch));
      gl.uniform4f(pulse, atrial, beat, eject, time);
      gl.uniform1f(heat, combo);
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    },
  };
}
export function project([x, y, z], { yaw, pitch }) {
  const a = x * Math.cos(yaw) + z * Math.sin(yaw),
    b = z * Math.cos(yaw) - x * Math.sin(yaw);
  return [a, y * Math.cos(pitch) - b * Math.sin(pitch), y * Math.sin(pitch) + b * Math.cos(pitch)];
}
// Preserve the gestures and the typographic silhouette on devices without WebGL.
function fallback(canvas, samples, anchors) {
  const ctx = canvas.getContext('2d');
  return {
    anchors,
    draw(s) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const k = (canvas.width / 540) * (1 - 0.052 * s.beat);
      ctx.setTransform(k, 0, 0, k, canvas.width / 2, canvas.height / 2);
      ctx.textAlign = 'center';
      samples
        .map(({ pos, normal, part }, i) => ({ p: project(pos, s), n: project(normal, s), part, i }))
        .filter((v) => v.n[2] > 0)
        .sort((a, b) => a.p[2] - b.p[2])
        .forEach(({ p, n, part, i }) => {
          const w = part < 2 ? 20 : 12;
          ctx.fillStyle = '#270419';
          ctx.fillRect(p[0] - w / 2, p[1] - 6, w, 8);
          ctx.fillStyle = n[0] < -0.34 ? '#ffc2e0' : n[2] > 0.6 ? '#ff429b' : '#be1360';
          ctx.font = 'bold ' + (part < 2 ? 9 : 6) + 'px serif';
          ctx.fillText(translations[i % 150][1], p[0], p[1], w);
        });
    },
  };
}
