(() => {
  'use strict'
  const sky = document.getElementById('sky')
  const book = document.getElementById('book')
  const motion = document.getElementById('motion')
  const preference = matchMedia('(prefers-reduced-motion: reduce)')
  const { sin, cos, PI, exp, min, max, sqrt } = Math
  const tau = PI * 2
  let width, height, scale, cx, cy, radius, density
  let stars, streams, leaves, sparks
  let running = !preference.matches, frame, last = 0, time = 0
  let flip = -8, pulse = -8, hitX, hitY
  let px = -1000, py = -1000, tiltX = 0, tiltY = 0, accent = 0
  const trail = []
  const points = new Float32Array(64000 * 6)
  let count = 0

  // One additive point draw per frame. Each point has a hot core and a soft halo.
  function renderer() {
    const gl = sky.getContext('webgl', { antialias: false, alpha: true, depth: false })
    if (!gl) {
      const ctx = sky.getContext('2d')
      const palette = new Array(4096)
      return () => {
        ctx.setTransform(scale, 0, 0, scale, 0, 0)
        ctx.clearRect(0, 0, width, height)
        ctx.globalCompositeOperation = 'lighter'
        for (let i = 0; i < count; i += 6) {
          const size = points[i+2]
          const r = min(15,points[i+3]*16) | 0
          const g = min(15,points[i+4]*16) | 0
          const b = min(15,points[i+5]*16) | 0
          const key = r*256+g*16+b
          if (!key) continue
          ctx.fillStyle = palette[key] ||= '#' + key.toString(16).padStart(3,'0')
          ctx.fillRect(points[i]-size/2, points[i+1]-size/2, size, size)
        }
      }
    }
    const program = gl.createProgram()
    function shader(type, source) {
      const part = gl.createShader(type)
      gl.shaderSource(part, source)
      gl.compileShader(part)
      if (!gl.getShaderParameter(part, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(part))
      gl.attachShader(program, part)
    }
    shader(gl.VERTEX_SHADER, [
      'attribute vec3 position, color;',
      'uniform vec3 viewport;',
      'varying lowp vec3 light;',
      'void main(){',
      '  gl_Position=vec4((position.xy/viewport.xy-.5)*vec2(2.,-2.),0.,1.);',
      '  gl_PointSize=max(2.,position.z*viewport.z*3.6);',
      '  light=color;',
      '}'
    ].join('\n'))
    shader(gl.FRAGMENT_SHADER, [
      'precision mediump float;',
      'varying lowp vec3 light;',
      'void main(){',
      '  vec2 p=gl_PointCoord-.5;',
      '  float d=dot(p,p);',
      '  float energy=exp(-d*50.)+.14*exp(-d*13.);',
      '  gl_FragColor=vec4(light*energy,energy*max(light.r,max(light.g,light.b)));',
      '}'
    ].join('\n'))
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, points.byteLength, gl.DYNAMIC_DRAW)
    for (const [name, offset] of [['position', 0], ['color', 12]]) {
      const location = gl.getAttribLocation(program, name)
      gl.enableVertexAttribArray(location)
      gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 24, offset)
    }
    const viewport = gl.getUniformLocation(program, 'viewport')
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    return () => {
      gl.viewport(0, 0, sky.width, sky.height)
      gl.uniform3f(viewport, width, height, scale)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, points.subarray(0, count))
      gl.drawArrays(gl.POINTS, 0, count / 6)
    }
  }
  let draw = renderer()
  const software = !!sky.getContext('2d')
  function point(x, y, size, light, r, g, b) {
    if (x < -8 || x > width+8 || y < -8 || y > height+8) return
    const dx = x-px, dy = y-py
    const dist = dx*dx + dy*dy
    if (dist < 12500) {
      const power = (1-dist/12500)**3
      x += dx * power * .36
      y += dy * power * .36
      light *= 1 + power
    }
    if (time-pulse < 1.65) {
      const rx = x-hitX, ry = y-hitY
      const d = sqrt(rx*rx + ry*ry) + 1
      const wave = (d - (time-pulse)*max(width,height)*.75)/58
      if (wave*wave < 7) {
        const a = exp(-wave*wave) * (1-(time-pulse)/1.65)
        x += rx/d * 20*a
        y += ry/d * 20*a
        light *= 1+2*a
      }
    }
    points[count++] = x
    points[count++] = y
    points[count++] = size
    points[count++] = r * light
    points[count++] = g * light
    points[count++] = b * light
  }

  function resize() {
    const bounds = sky.getBoundingClientRect(), rect = book.getBoundingClientRect()
    width = bounds.width
    height = bounds.height
    scale = min(devicePixelRatio, 2, 2600/max(width,height))
    sky.width = Math.round(width*scale)
    sky.height = Math.round(height*scale)
    cx = rect.x-bounds.x+rect.width/2
    cy = rect.y-bounds.y+rect.height/2
    radius = rect.width/2
    document.body.style.setProperty('--center', cy+'px')
    density = min(1, max(.5, radius/230)) * (software ? .54 : 1)
    // Fixed seeds keep the same specks on the page while resizing or pausing.
    let seed = 257
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
    const noise = () => rand()+rand()+rand()-1.5
    const make = (n, fn) => Array.from({length: Math.round(n)}, (_,i) => fn(i))
    stars = make(min(2600,width*height/620), () => ({
      x: rand()*width, y: rand()*height, z: rand()**3, phase: rand()*tau
    }))
    streams = make(min(20800, width*14) * (software ? .48 : 1), i => ({
      u: rand(), v: i%5 ? rand() : .58+noise()*.038, band: i%3, fuzz: noise()*(rand()**4+.025),
      size: .5+rand()**2*1.45, phase: rand()*tau
    }))
    leaves = []
    for (let layer=0; layer<4; layer++) {
      const cols = Math.round((layer===2 ? 91 : 61)*sqrt(density))
      const rows = Math.round(cols*.79)
      for (let i=0; i<cols; i++) {
        for (let j=0; j<rows; j++) {
          const u = (i+rand()*.39)/cols, v = (j+rand()*.39)/rows
          const fuzz = rand()**6 * u**3 * (layer===2 ? .12 : .018)
          leaves.push({u, v, layer, x: noise()*fuzz, y: noise()*fuzz,
            phase: rand()*tau, size: .72+rand()**2*1.28, glow: .45+.8*rand()})
        }
      }
    }
    sparks = make(2600*density, () => ({
      u: rand(), v: rand(), z: rand(), side: rand()>.45 ? 1 : -1,
      phase: rand()*tau, size: .6+rand()**3*2.25
    }))
    render()
  }

  function background() {
    for (const s of stars) {
      const t = s.phase+time*.32
      const x = s.x + s.z*(sin(t)*16+tiltX*26)
      const y = s.y + s.z*(cos(t)*20+tiltY*26)
      point(x,y,.75+1.7*s.z, (.09+.57*s.z)*(.74+.26*sin(t*3)),.51,.79,1)
    }
    // Three ribbons share the binding, then twist independently towards the edges.
    for (const p of streams) {
      const x = (p.u-.5)*(width+40) + sin(time*.43+p.phase)*4
      const u = x/width, a = Math.abs(x)/radius
      const f = p.v-.5, band = p.band
      const phase = u*10 + time*.33 + band*1.69
      const envelope = min(1, a*.88)
      const y = radius*(.13 + envelope*(
        .28*sin(phase + f*.94) + .21*cos(phase*1.42+band) +
        .28*f*sin(u*16-time*.42) + .42*p.fuzz + (band-1)*.22))
      const shimmer = .57+.35*sin(u*26+time*1.1+p.phase)+.08*cos(p.phase*16)
      const brightness = (.12+.92*shimmer) * min(1, max(0, a-.57)*2.3)**2 *
        (band===1 ? 1.14 : .63) * (1-.52*Math.abs(p.fuzz)) * (1+accent*u*1.1)
      const teal = .5+.5*sin(u*4.6+band*.55-.25)
      point(cx+x, cy+y+tiltY*9, p.size, brightness, .17+.16*(band===0), .27+.58*teal, 1)
    }
  }

  function pages() {
    const progress = (time-flip)/2.25
    const turning = progress >= 0 && progress <= 1
    const angle = turning ? PI*(.5-.5*cos(PI*progress)) : 0
    const lift = sin(angle), facing = cos(angle)
    const drift = .021*sin(time*.67)
    const breath = .018*sin(time*1.3)
    const size = max(.7, radius/215) / sqrt(density)
    for (const p of leaves) {
      const {u,v,layer} = p
      if (layer===3 && !turning) break
      for (let side=-1; side<=1; side+=2) {
        if (layer===3 && side<0) continue
        const loft = layer===3 ? lift : 0
        const direction = layer===3 ? facing : side
        const depth = min(layer,2)/2
        const arc = sin(PI*u)
        const turn = loft*(.45+.08*(1-v))
        const curl = (.055+.088*depth+breath)*arc
        const edge = .19+depth*(.31+.09*direction) + breath
        const dx = u*(1-depth*.19+.044*(v-.5))
        const x = direction*dx + turn*arc*.24 + p.x
        const y = .635-(1-v)*(.65+.07*u) - u*(edge+turn) - curl + p.y
        const z = v*.54+.3*depth+loft*u
        const X = cx + radius*(x+.085*tiltX*z+drift*z)
        const Y = cy + radius*(y+.08*tiltY*z+.027*tiltX*x+breath*.72)
        const crest = (1-v)**6
        const flash = max(0,cos(5.2*u+v*1.4-time*1.36+side))**12
        const fold = v**16
        const opacity = layer===3 ? min(1, lift*3) : layer===2 ? 1 :
          (.15+.75*u**4+.88*fold) * (.4+.6*u)
        const ink = p.glow * opacity * (.51+.33*(1-v)+.48*crest+.53*flash+1.19*fold) *
          (.87+.13*sin(time*2+p.phase)) * (.59+.48*u) * (1+.52*accent*direction)
        const teal = (direction+1)*.5
        point(X,Y,p.size*size,ink,
          .09+.36*crest+.21*flash+.25*fold+.1*(1-teal),
          .24+.50*teal+.36*(1-v)+.23*flash+.23*fold, 1-.15*teal*v)
      }
    }
    for (const p of sparks) {
      const age = (p.u+time*(.038+.042*p.z))%1
      const x = p.side*(.68+age*(.55+p.z)+.13*sin(p.phase+age*3))
      const y = -.47+.75*p.v - age*(.35+p.z) + .19*sin(p.phase+age*5)
      const gain = sin(age*PI)*(.55+.45*sin(p.phase+time*1.8))
      point(cx+x*radius, cy+y*radius, p.size*size, gain, .32, p.side>0 ? .98 : .56, 1)
    }
  }

  function render() {
    count = 0
    background()
    pages()
    for (const p of trail) {
      const age = (time-p.born)/.78
      if (age >= 1) continue
      const x = p.x+p.dx*age
      const y = p.y+p.dy*age-24*age*age
      point(x,y,p.size,(1-age)**2,.46,.68+.3*p.hue,1)
    }
    draw()
  }
  function animate(now) {
    frame = requestAnimationFrame(animate)
    const elapsed = now-last
    if (elapsed < (software ? 39 : 15)) return
    last = now
    const dt = min(.05, elapsed/1000)
    time += dt
    const ease = 1-exp(-5*dt)
    tiltX += ((px < 0 ? 0 : px/width*2-1)-tiltX)*ease
    tiltY += ((py < 0 ? 0 : py/height*2-1)-tiltY)*ease
    const hover = document.querySelector('.downloads a:is(:hover,:focus-visible)')
    accent += ((hover ? (hover.id==='mac' ? -1 : 1) : 0)-accent)*ease
    if (time-flip > 14) flip = time
    render()
  }
  function schedule() {
    cancelAnimationFrame(frame)
    if (running && !document.hidden && !lost) {
      last = performance.now()
      frame = requestAnimationFrame(animate)
    }
    motion.classList.toggle('paused', !running)
    motion.setAttribute('aria-label',running ? '暂停动效' : '播放动效')
  }
  let lost = false
  sky.addEventListener('webglcontextlost', e => {
    e.preventDefault()
    lost = true
    schedule()
    document.body.classList.remove('ready')
  })
  sky.addEventListener('webglcontextrestored', () => {
    draw = renderer()
    lost = false
    resize()
    document.body.classList.add('ready')
    schedule()
  })
  document.addEventListener('visibilitychange', schedule)
  motion.onclick = () => { running = !running; schedule() }
  preference.addEventListener('change', () => { running = !preference.matches; schedule() })
  window.addEventListener('pointermove', e => {
    if (!running || e.pointerType==='touch') return
    if (px >= 0 && !e.target.closest('a,button')) {
      const dx = e.pageX-px, dy = e.pageY-py
      const n = min(16,Math.floor(Math.hypot(dx,dy)/3))
      for (let i=0; i<n; i++) {
        trail.push({ x:px+dx*i/n, y:py+dy*i/n, born:time,
          dx:(Math.random()-.5)*60, dy:(Math.random()-.5)*60,
          size:.8+Math.random()*1.8, hue:Math.random() })
      }
      if (trail.length>240) trail.splice(0,trail.length-240)
    }
    px = e.pageX
    py = e.pageY
  })
  document.documentElement.onpointerleave = () => { px = py = -1000 }
  sky.addEventListener('pointerdown', e => {
    if (!running || e.button!==0) return
    hitX = e.pageX
    hitY = e.pageY
    pulse = time
    if (time-flip > 2.25) flip = time
  })
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(document.body)
  observer.observe(book)
  document.body.classList.add('ready')
  motion.hidden = false
  schedule()
})()
