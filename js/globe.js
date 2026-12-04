/*
  Hero globe: a slowly turning Earth with links travelling between classrooms.

  - The Earth is two NASA images (day and night) wrapped on a sphere in WebGL,
    lit from one side so the dark half shows city lights.
  - The links are drawn on a second canvas on top.
  - If WebGL or the images are unavailable, the still image in the page stays.
  - People who ask their device for less motion get a single still frame.
*/
(function () {
  'use strict';

  var host = document.querySelector('[data-globe]');
  if (!host) return;
  var earth = host.querySelector('.globe__earth');
  var links = host.querySelector('.globe__links');
  if (!earth || !links || !links.getContext) return;

  var gl = null;
  try {
    gl = earth.getContext('webgl', { alpha: true, antialias: true }) ||
         earth.getContext('experimental-webgl', { alpha: true, antialias: true });
  } catch (e) { gl = null; }
  if (!gl) return;
  var ctx = links.getContext('2d');

  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var RADIUS = 0.86;                    // globe radius, as a share of half the canvas
  var TILT = 0.34;                      // radians; the north pole leans toward the viewer
  var TURN = (Math.PI * 2) / 96;        // radians per second: one turn in 96 seconds
  var START = (18 - 77.6) * Math.PI / 180;  // begin with India a little right of centre
  var SUN = normalize([-0.72, 0.3, 0.62]);  // light from the upper left; night falls on the right

  /* ---------- Earth (WebGL) ---------- */
  var VERT = 'attribute vec2 aPos; varying vec2 vP; void main(){ vP = aPos; gl_Position = vec4(aPos, 0.0, 1.0); }';
  var FRAG = [
    'precision highp float;',
    'uniform sampler2D uDay; uniform sampler2D uNight;',
    'uniform float uSpin; uniform float uTilt; uniform float uR; uniform float uPx; uniform vec3 uSun;',
    'varying vec2 vP;',
    'void main(){',
    '  vec2 p = vP / uR;',
    '  float r = length(p);',
    '  if (r > 1.0) {',
    '    float h = exp(-(r - 1.0) * 16.0) * 0.42;',           // thin glow of atmosphere
    '    float side = 0.45 + 0.55 * smoothstep(-0.6, 0.5, dot(normalize(vec3(p, 0.0)), uSun));',
    '    float a = h * side;',
    '    gl_FragColor = vec4(vec3(0.42, 0.66, 1.0) * a, a);',
    '    return;',
    '  }',
    '  vec3 n = vec3(p, sqrt(1.0 - r * r));',
    '  float ct = cos(uTilt); float st = sin(uTilt);',
    '  vec3 e = vec3(n.x, n.y * ct + n.z * st, -n.y * st + n.z * ct);',
    '  float cs = cos(uSpin); float ss = sin(uSpin);',
    '  e = vec3(e.x * cs - e.z * ss, e.y, e.x * ss + e.z * cs);',
    '  vec2 uv = vec2(atan(e.x, e.z) / 6.28318530718 + 0.5, 0.5 - asin(clamp(e.y, -1.0, 1.0)) / 3.14159265359);',
    '  vec3 day = texture2D(uDay, uv).rgb;',
    '  vec3 night = texture2D(uNight, uv).rgb;',
    '  float d = dot(n, uSun);',
    '  float lit = smoothstep(-0.16, 0.3, d);',
    '  float grey = dot(day, vec3(0.299, 0.587, 0.114));',
    '  day = mix(vec3(grey), day, 0.9) * (0.5 + 0.62 * max(d, 0.0));',
    '  vec3 lights = max(night - 0.07, 0.0) * 2.1 * vec3(1.0, 0.84, 0.58);',
    '  vec3 dark = day * 0.05 + vec3(0.012, 0.03, 0.07) + lights;',
    '  vec3 col = mix(dark, day, lit);',
    '  float rim = pow(1.0 - n.z, 3.0);',
    '  col += vec3(0.3, 0.56, 1.0) * rim * (0.22 + 0.5 * lit);',
    '  float a = 1.0 - smoothstep(1.0 - uPx * 1.5, 1.0, r);',
    '  gl_FragColor = vec4(col * a, a);',
    '}'
  ].join('\n');

  function shader(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  }
  var vs = shader(gl.VERTEX_SHADER, VERT);
  var fs = shader(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return;
  var prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);

  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  var aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  var uSpin = gl.getUniformLocation(prog, 'uSpin');
  var uPx = gl.getUniformLocation(prog, 'uPx');
  gl.uniform1f(gl.getUniformLocation(prog, 'uTilt'), TILT);
  gl.uniform1f(gl.getUniformLocation(prog, 'uR'), RADIUS);
  gl.uniform3fv(gl.getUniformLocation(prog, 'uSun'), SUN);
  gl.uniform1i(gl.getUniformLocation(prog, 'uDay'), 0);
  gl.uniform1i(gl.getUniformLocation(prog, 'uNight'), 1);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  function texture(unit, img) {
    var t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  /* ---------- Links (2D canvas) ---------- */
  // Illustrative classrooms on six continents. Bengaluru is home; the others are not labelled.
  var HOME = [12.97, 77.59];
  var PLACES = [
    HOME,
    [51.5, -0.1], [52.5, 13.4], [40.7, -74.0], [43.7, -79.4], [19.4, -99.1],
    [-23.5, -46.6], [-1.3, 36.8], [-33.9, 18.4], [25.2, 55.3], [1.35, 103.8],
    [35.7, 139.7], [37.5, 127.0], [-33.9, 151.2], [6.5, 3.4]
  ].map(function (p) { return toVec(p[0], p[1]); });
  var ROUTES = [
    [0, 1], [0, 2], [0, 3], [0, 6], [0, 7], [0, 8], [0, 9], [0, 10], [0, 11], [0, 13],
    [1, 3], [2, 14], [4, 5], [10, 12], [6, 14], [13, 11]
  ].map(function (r, i) {
    var a = PLACES[r[0]];
    var b = PLACES[r[1]];
    var angle = Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
    var pts = [];
    var steps = 48;
    for (var k = 0; k <= steps; k++) {
      var t = k / steps;
      var v = slerp(a, b, t, angle);
      var lift = 1 + (0.05 + 0.2 * angle / Math.PI) * Math.sin(Math.PI * t);
      pts.push([v[0] * lift, v[1] * lift, v[2] * lift]);
    }
    return { pts: pts, offset: (i * 0.37) % 1, period: 5.5 + (i % 4) * 0.9 };
  });

  function normalize(v) {
    var l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
    return [v[0] / l, v[1] / l, v[2] / l];
  }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function toVec(lat, lon) {
    var la = lat * Math.PI / 180;
    var lo = lon * Math.PI / 180;
    return [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)];
  }
  function slerp(a, b, t, angle) {
    if (angle < 1e-5) return a;
    var s = Math.sin(angle);
    var k0 = Math.sin((1 - t) * angle) / s;
    var k1 = Math.sin(t * angle) / s;
    return [a[0] * k0 + b[0] * k1, a[1] * k0 + b[1] * k1, a[2] * k0 + b[2] * k1];
  }

  var size = 0;      // canvas size in device pixels
  var cosT = Math.cos(TILT);
  var sinT = Math.sin(TILT);

  // Earth coordinates -> screen. Returns [x, y, depth, shown].
  function project(v, cs, ss) {
    var x = v[0] * cs + v[2] * ss;
    var z = -v[0] * ss + v[2] * cs;
    var y = v[1] * cosT - z * sinT;
    z = v[1] * sinT + z * cosT;
    var shown = z > 0 || (x * x + y * y) > 1.0;
    var half = size / 2;
    return [half + x * RADIUS * half, half - y * RADIUS * half, z, shown];
  }

  var PALETTES = {
    gold: { line: '240, 217, 168', trail: '255, 236, 190', head: '#FFF6DE', glow: '255, 220, 150', dot: '240, 217, 168' },
    red:  { line: '255, 112, 96',  trail: '255, 128, 110', head: '#FFE3DC', glow: '255, 80, 64',   dot: '255, 140, 120' }
  };

  function drawLinks(spin, time) {
    var C = PALETTES[host.getAttribute('data-links')] || PALETTES.gold;
    var cs = Math.cos(spin);
    var ss = Math.sin(spin);
    var unit = size / 720;
    ctx.clearRect(0, 0, size, size);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ROUTES.forEach(function (route) {
      var p = route.pts.map(function (v) { return project(v, cs, ss); });

      // the faint standing line
      ctx.strokeStyle = 'rgba(' + C.line + ', 0.4)';
      ctx.lineWidth = 1.1 * unit;
      ctx.beginPath();
      var pen = false;
      for (var i = 0; i < p.length; i++) {
        if (!p[i][3]) { pen = false; continue; }
        if (pen) ctx.lineTo(p[i][0], p[i][1]); else ctx.moveTo(p[i][0], p[i][1]);
        pen = true;
      }
      ctx.stroke();

      if (calm) return;
      // the travelling light: bright head, fading tail
      var u = ((time / route.period) + route.offset) % 1.35;
      if (u > 1.12) return;
      var head = Math.min(p.length - 1, Math.floor(u * (p.length - 1)));
      var tail = 9;
      for (var k = Math.max(1, head - tail); k <= head; k++) {
        if (!p[k][3] || !p[k - 1][3]) continue;
        var f = 1 - (head - k) / tail;
        ctx.strokeStyle = 'rgba(' + C.trail + ', ' + (0.95 * f).toFixed(3) + ')';
        ctx.lineWidth = (1.2 + 1.5 * f) * unit;
        ctx.beginPath();
        ctx.moveTo(p[k - 1][0], p[k - 1][1]);
        ctx.lineTo(p[k][0], p[k][1]);
        ctx.stroke();
      }
      if (u <= 1 && p[head][3]) {
        ctx.fillStyle = C.head;
        ctx.shadowColor = 'rgba(' + C.glow + ', 0.95)';
        ctx.shadowBlur = 10 * unit;
        ctx.beginPath();
        ctx.arc(p[head][0], p[head][1], 2.4 * unit, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    });

    // classrooms
    PLACES.forEach(function (v, i) {
      var q = project(v, cs, ss);
      if (q[2] <= 0.02) return;
      var fade = Math.min(1, q[2] * 4);
      if (i === 0) {
        if (!calm) {
          for (var ring = 0; ring < 2; ring++) {
            var t = ((time / 3.6) + ring * 0.5) % 1;
            ctx.strokeStyle = 'rgba(' + C.trail + ', ' + (0.7 * (1 - t) * fade).toFixed(3) + ')';
            ctx.lineWidth = 1.3 * unit;
            ctx.beginPath();
            ctx.arc(q[0], q[1], (6 + 20 * t) * unit, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        ctx.fillStyle = 'rgba(255, 255, 255, ' + fade.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(q[0], q[1], 4.6 * unit, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(' + C.dot + ', ' + (0.95 * fade).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(q[0], q[1], 2.6 * unit, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  /* ---------- Frame loop ---------- */
  function resize() {
    var css = host.clientWidth || 600;
    var dpr = Math.min(window.devicePixelRatio || 1, css < 520 ? 1.5 : 2);
    var px = Math.max(240, Math.round(css * dpr));
    if (px === size) return false;
    size = px;
    earth.width = earth.height = links.width = links.height = px;
    gl.viewport(0, 0, px, px);
    gl.uniform1f(uPx, 2 / (px * RADIUS));
    return true;
  }

  var running = false;
  var visible = true;
  var began = 0;
  var last = 0;
  var spin = START;
  var velocity = 0;        // radians per second added by a flick; fades out
  var dragging = false;

  function draw(time) {
    gl.uniform1f(uSpin, spin);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    drawLinks(spin, time);
  }

  function frame(ts) {
    if (!running) return;
    window.requestAnimationFrame(frame);
    if (ts - last < 30) return;         // about 30 frames a second is plenty for a slow turn
    var dt = last ? Math.min(0.1, (ts - last) / 1000) : 0;
    last = ts;
    if (!began) began = ts;
    if (!dragging) {
      spin += (calm ? 0 : TURN) * dt + velocity * dt;
      velocity *= Math.pow(0.04, dt);   // a flick dies away in about a second
      if (Math.abs(velocity) < 0.002) velocity = 0;
    }
    resize();
    draw((ts - began) / 1000);
  }

  function setRunning(on) {
    if (calm && !dragging && !velocity) on = false;
    if (on && !running) {
      running = true;
      last = 0;
      window.requestAnimationFrame(frame);
    } else if (!on) {
      running = false;
    }
  }

  /* ---------- Drag to turn the Earth ---------- */
  // Mouse: drag anywhere on the globe. Touch: a sideways swipe turns it,
  // an up-and-down swipe still scrolls the page (touch-action: pan-y).
  function onGlobe(e) {
    var r = host.getBoundingClientRect();
    var dx = e.clientX - (r.left + r.width / 2);
    var dy = e.clientY - (r.top + r.height / 2);
    return Math.sqrt(dx * dx + dy * dy) <= r.width / 2 * RADIUS * 1.04;
  }
  var lastX = 0;
  var lastT = 0;
  host.addEventListener('pointerdown', function (e) {
    if (!onGlobe(e) || (e.pointerType === 'mouse' && e.button !== 0)) return;
    dragging = true;
    velocity = 0;
    lastX = e.clientX;
    lastT = e.timeStamp;
    host.classList.add('is-dragging');
    try { host.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
    setRunning(true);
  });
  host.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    var perPixel = Math.PI / (host.clientWidth * RADIUS);   // half a turn across the globe's width
    var d = (e.clientX - lastX) * perPixel;
    var dt = Math.max(1, e.timeStamp - lastT) / 1000;
    spin -= d;
    velocity = 0.7 * velocity + 0.3 * (-d / dt);
    lastX = e.clientX;
    lastT = e.timeStamp;
    if (calm) draw(0);
  });
  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    host.classList.remove('is-dragging');
    if (e && e.timeStamp - lastT > 120) velocity = 0;   // held still before letting go
    velocity = Math.max(-4, Math.min(4, velocity));
    if (calm) velocity = 0;
    setRunning(visible && !document.hidden);
  }
  host.addEventListener('pointerup', endDrag);
  host.addEventListener('pointercancel', endDrag);
  host.addEventListener('lostpointercapture', endDrag);

  function start() {
    resize();
    draw(0);
    host.classList.add('is-live');
    if (calm) {
      window.addEventListener('resize', function () { if (resize()) draw(0); });
      return;
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        setRunning(visible && !document.hidden);
      }).observe(host);
    }
    document.addEventListener('visibilitychange', function () { setRunning(visible && !document.hidden); });
    setRunning(true);
  }

  /* ---------- Load the two images, then begin ---------- */
  var pending = 2;
  var failed = false;
  var base = 'assets/img/earth/';
  [['earth-day.jpg', 0], ['earth-night.jpg', 1]].forEach(function (item) {
    var img = new Image();
    img.onload = function () {
      if (failed) return;
      try { texture(item[1], img); } catch (e) { failed = true; return; }
      pending -= 1;
      if (pending === 0) start();
    };
    img.onerror = function () { failed = true; };
    img.src = base + item[0];
  });
})();
