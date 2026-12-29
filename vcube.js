/* MW Studio – the view cube, one for the order site and the assembly window: a rounded glass cube with the names of the sides.
   MWCube(tr) → { sc, cam, zones, labels(), draw(renderer, quaternion, hot, x, y, w, W, H) }; zones = 26 invisible boxes for tapping, userData.d = the direction to look from. */
window.MWCube = tr => {
  const T = THREE, sc = new T.Scene(), cam = new T.OrthographicCamera(-.9, .9, .9, -.9, .1, 10), zones = [], IN = .3, R = .11, V = (x, y, z) => new T.Vector3(x, y, z);
  // tapping: a side, an edge or a corner
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) {
    if (!i && !j && !k) continue; const z = v => v ? .5 - IN : 2 * IN, p = v => v * (.5 + IN) / 2, m = new T.Mesh(new T.BoxGeometry(z(i), z(j), z(k)));
    m.position.set(p(i), p(j), p(k)); m.visible = false; m.userData.d = V(i, j, k); sc.add(m); zones.push(m); }
  // the glass: a box with round edges; the light stays with the viewer, the rim is brighter, and the place under the finger lights up
  const g = new T.BoxGeometry(1, 1, 1, 14, 14, 14), P = g.attributes.position, N = g.attributes.normal, a = V(), b = V();
  for (let i = 0; i < P.count; i++) { a.fromBufferAttribute(P, i); b.copy(a).clampScalar(-.5 + R, .5 - R); a.sub(b).normalize(); N.setXYZ(i, a.x, a.y, a.z); b.addScaledVector(a, R); P.setXYZ(i, b.x, b.y, b.z); }
  const uni = { hot: { value: V() } }, glass = (side, back) => new T.ShaderMaterial({ side, transparent: true, depthWrite: !back, uniforms: uni,
    vertexShader: 'varying vec3 n,p;void main(){n=normalize(normalMatrix*normal);p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 n,p;uniform vec3 hot;void main(){vec3 m=normalize(n);${back ? 'gl_FragColor=vec4(.78,.92,1.,.10+.16*pow(1.-abs(m.z),2.));' : `
      float l=clamp(dot(m,normalize(vec3(-.35,.8,.55))),0.,1.),f=pow(1.-clamp(m.z,0.,1.),3.),e=max(max(min(abs(p.x),abs(p.y)),min(abs(p.y),abs(p.z))),min(abs(p.x),abs(p.z)));
      vec3 c=mix(vec3(.13,.33,.60),vec3(.60,.82,.98),l*l*.95);float rim=smoothstep(.40,.475,e);c=mix(c,vec3(.88,.96,1.),rim*.62+f*.25);float al=.5+.24*l+.2*rim;
      if(dot(hot,hot)>.5){vec3 z=sign(p)*step(vec3(${IN.toFixed(3)}),abs(p));if(distance(z,hot)<.1){c=mix(c,vec3(1.,.74,.34),.85);al=.96;}}
      gl_FragColor=vec4(c,al);`}}` });
  const B = new T.Mesh(g, glass(T.BackSide, true)), F = new T.Mesh(g, glass(T.FrontSide, false)); B.renderOrder = 1; F.renderOrder = 2; sc.add(B, F);
  let faces = [];
  function labels() {
    for (const m of faces) { sc.remove(m); m.material.map.dispose(); m.material.dispose(); m.geometry.dispose(); } faces = []; const h = Math.PI / 2;
    for (const [t, x, rx, ry] of [['חזית', [0, 0, 1], 0, 0], ['אחור', [0, 0, -1], 0, 2 * h], ['ימין', [1, 0, 0], 0, h], ['שמאל', [-1, 0, 0], 0, -h], ['מעל', [0, 1, 0], -h, 0], ['מתחת', [0, -1, 0], h, 0]]) {
      const c = document.createElement('canvas'), q = c.getContext('2d'), w = tr(t); c.width = c.height = 256; q.font = '700 100px Heebo,Arial,sans-serif'; const s = Math.min(112, 100 * 214 / q.measureText(w).width);
      q.font = `700 ${s}px Heebo,Arial,sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.direction = /[\u0590-\u05FF]/.test(w) ? 'rtl' : 'ltr'; q.shadowColor = 'rgba(6,28,62,.75)'; q.shadowBlur = 10; q.fillStyle = '#fff'; q.fillText(w, 128, 134);
      const x2 = new T.CanvasTexture(c); x2.encoding = T.sRGBEncoding; x2.anisotropy = 8; const m = new T.Mesh(new T.PlaneGeometry(.78, .78), new T.MeshBasicMaterial({ map: x2, transparent: true, toneMapped: false, depthWrite: false }));
      m.rotation.set(rx, ry, 0); m.position.set(...x).multiplyScalar(.503); m.userData.n = V(...x); m.renderOrder = 3; sc.add(m); faces.push(m); } }
  labels();
  return { sc, cam, zones, labels, draw(ren, q, hot, x, y, w, W, H) {
    cam.quaternion.copy(q); a.set(0, 0, 1).applyQuaternion(q); cam.position.copy(a).multiplyScalar(4); uni.hot.value.copy(hot ? hot.userData.d : b.set(0, 0, 0));
    for (const m of faces) { const d = m.userData.n.dot(a); m.visible = d > .12; m.material.opacity = Math.min(1, (d - .12) / .3); }   // a name seen from the side fades out instead of being squeezed
    ren.autoClear = false; ren.setScissorTest(true); ren.setScissor(x, y, w, w); ren.setViewport(x, y, w, w); ren.clearDepth(); ren.render(sc, cam); ren.setScissorTest(false); ren.setViewport(0, 0, W, H); ren.autoClear = true; } };
};
