// Fundo da tela inicial: malha de ícones de linguagens ondulando, que segue o mouse e faz ondas no clique.
// O three.js só é baixado quando a Home abre.
const ICONES = ['{ }', '</>', 'C#', 'TS', 'JS', 'Py', 'λ', '=>', 'SQL', 'Go', 'fn', '#', '( )', '$_', '[ ]', ';'];

// Cada ícone vira uma textura: só o texto em mono, sem moldura.
// Desenhado em branco; a cor do tema vem por ponto (vertexColors).
function textura(T: typeof import('three'), texto: string, fonte: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff';
  g.font = `700 ${texto.length > 2 ? 44 : 60}px ${fonte}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(texto, 64, 66);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}

export async function fundo3d(canvas: HTMLCanvasElement): Promise<() => void> {
  const T = await import('three');
  const estilo = getComputedStyle(canvas);
  const cor = (v: string) => new T.Color(estilo.getPropertyValue(v).trim());
  await document.fonts.ready; // a fonte mono precisa estar carregada antes de desenhar os ícones
  const COLS = 120, LINHAS = 80, ESP = 1.7, N = COLS * LINHAS; // denso: lê como um mar, não como ícones soltos

  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const cena = new T.Scene();
  cena.fog = new T.Fog(cor('--bg'), 35, 100); // ícones distantes somem no fundo
  const camera = new T.PerspectiveCamera(60, 1, 0.1, 200);
  camera.position.set(0, 26, 6); // começa na posição final; sem isso o primeiro segundo mostra o horizonte vazio
  const alvo = new T.Vector3(0, 0, -10); // câmera olhando bem para baixo: a malha ocupa a tela toda, sem horizonte vazio

  // cada ponto da grade ganha um ícone e uma cor do tema
  const gx = new Float32Array(N), gz = new Float32Array(N), base: number[][] = [];
  const paleta = ['--acento', '--verde', '--roxo', '--amarelo'].map(cor);
  const fonte = estilo.getPropertyValue('--mono').trim();
  const grupos = ICONES.map(icone => ({
    idx: [] as number[], pos: new Float32Array(0), cores: new Float32Array(0), geo: new T.BufferGeometry(),
    mat: new T.PointsMaterial({ size: 1.3, map: textura(T, icone, fonte), vertexColors: true, transparent: true, depthWrite: false }),
  }));
  for (let i = 0; i < N; i++) {
    const c = i % COLS, l = Math.floor(i / COLS);
    gx[i] = (c - COLS / 2) * ESP + (l % 2) * ESP / 2; // linhas alternadas deslocadas: parece menos uma tabela
    gz[i] = l * ESP - 100; // de z=-100 (horizonte) até z≈+34 (embaixo da câmera)
    let h = Math.imul(i ^ (i >>> 16), 0x45d9f3b); // hash do índice: espalha ícones e cores sem padrões repetidos
    h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); h = (h ^ (h >>> 16)) >>> 0;
    grupos[h % ICONES.length].idx.push(i);
    const k = paleta[(h >>> 4) % paleta.length]; // >>> e não >>: h passa de 2^31 e >> daria índice negativo
    base[i] = [k.r, k.g, k.b];
  }
  for (const g of grupos) {
    g.pos = new Float32Array(g.idx.length * 3);
    g.cores = new Float32Array(g.idx.length * 3);
    g.geo.setAttribute('position', new T.BufferAttribute(g.pos, 3));
    g.geo.setAttribute('color', new T.BufferAttribute(g.cores, 3));
    cena.add(new T.Points(g.geo, g.mat));
  }

  // mouse → ponto no chão (y = 0); suavizado para o movimento não tremer
  const plano = new T.Plane(new T.Vector3(0, 1, 0), 0), raio = new T.Raycaster();
  const ndc = new T.Vector2(0, 0), mouse = new T.Vector3(0, 0, -15), suave = mouse.clone(), achado = new T.Vector3();
  let forca = 0, forcaAlvo = 0, agora = 0;
  const ondas: { x: number; z: number; t: number }[] = [];

  const paraChao = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raio.setFromCamera(ndc, camera);
    return raio.ray.intersectPlane(plano, achado);
  };
  const mover = (e: PointerEvent) => { if (paraChao(e)) { mouse.copy(achado); forcaAlvo = 1; } };
  const sair = () => { forcaAlvo = 0; };
  const clicar = (e: PointerEvent) => {
    if (!paraChao(e)) return;
    ondas.push({ x: achado.x, z: achado.z, t: agora });
    if (ondas.length > 5) ondas.shift();
  };
  // o canvas não recebe eventos (fica atrás dos cartões), então escutamos a página
  const host = canvas.parentElement!;
  host.addEventListener('pointermove', mover);
  host.addEventListener('pointerleave', sair);
  host.addEventListener('pointerdown', clicar);

  const desenhar = (t: number) => {
    agora = t;
    suave.lerp(mouse, 0.08);
    forca += (forcaAlvo - forca) * 0.05;
    // câmera inclina levemente na direção do mouse (paralaxe)
    camera.position.x += (ndc.x * 4 - camera.position.x) * 0.04;
    camera.position.y += (26 + ndc.y * 2 - camera.position.y) * 0.04;
    camera.lookAt(alvo);

    for (const g of grupos) {
      for (let j = 0; j < g.idx.length; j++) {
        const i = g.idx[j], x = gx[i], z = gz[i];
        let y = Math.sin(x * 0.08 + t) * Math.cos(z * 0.09 + t * 0.7) * 2.5 + Math.sin((x + z) * 0.04 + t * 0.5) * 1.5;
        const dx = x - suave.x, dz = z - suave.z;
        const perto = Math.exp(-(dx * dx + dz * dz) / 160) * forca;
        y += perto * 6;
        let brilho = perto;
        for (const o of ondas) {
          const idade = t - o.t, d = Math.hypot(x - o.x, z - o.z);
          const anel = Math.exp(-((d - idade * 30) ** 2) / 25) * Math.max(0, 1 - idade / 3);
          y += anel * 4; brilho += anel;
        }
        g.pos[3 * j] = x; g.pos[3 * j + 1] = y; g.pos[3 * j + 2] = z;
        const b = Math.min(1, 0.45 + brilho * 0.9), [r, gr, bl] = base[i];
        g.cores[3 * j] = Math.min(1, r * b + brilho * 0.25);
        g.cores[3 * j + 1] = Math.min(1, gr * b + brilho * 0.25);
        g.cores[3 * j + 2] = Math.min(1, bl * b + brilho * 0.25);
      }
      g.geo.attributes['position'].needsUpdate = true;
      g.geo.attributes['color'].needsUpdate = true;
    }
    while (ondas.length && t - ondas[0].t > 3) ondas.shift();
    renderer.render(cena, camera);
  };

  const medir = new ResizeObserver(() => {
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.updateProjectionMatrix();
    desenhar(agora); // com movimento reduzido este é o único quadro
  });
  medir.observe(canvas);

  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    renderer.setAnimationLoop(ms => desenhar(ms / 1000 * 0.6));

  return () => {
    renderer.setAnimationLoop(null);
    medir.disconnect();
    host.removeEventListener('pointermove', mover);
    host.removeEventListener('pointerleave', sair);
    host.removeEventListener('pointerdown', clicar);
    for (const g of grupos) { g.geo.dispose(); g.mat.map?.dispose(); g.mat.dispose(); }
    renderer.dispose();
  };
}
