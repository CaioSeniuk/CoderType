// Fundo da tela inicial: malha de pontos ondulando. O three.js só é baixado quando a Home abre.
export async function fundo3d(canvas: HTMLCanvasElement): Promise<() => void> {
  const T = await import('three');
  const cor = (v: string) => new T.Color(getComputedStyle(canvas).getPropertyValue(v).trim());
  const COLS = 70, LINHAS = 40;

  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const cena = new T.Scene();
  cena.fog = new T.Fog(cor('--bg'), 10, 45); // pontos distantes somem no fundo
  const camera = new T.PerspectiveCamera(60, 1, 0.1, 100);
  camera.position.set(0, 5, 8);
  camera.lookAt(0, 0, -15);

  const pos = new Float32Array(COLS * LINHAS * 3);
  for (let i = 0; i < COLS * LINHAS; i++) {
    pos[3 * i] = (i % COLS) - COLS / 2;
    pos[3 * i + 2] = Math.floor(i / COLS) - LINHAS;
  }
  const geometria = new T.BufferGeometry();
  geometria.setAttribute('position', new T.BufferAttribute(pos, 3));
  const material = new T.PointsMaterial({ color: cor('--acento'), size: 0.14 });
  cena.add(new T.Points(geometria, material));

  const desenhar = (t: number) => {
    for (let i = 0; i < COLS * LINHAS; i++)
      pos[3 * i + 1] = Math.sin(pos[3 * i] * 0.35 + t) * Math.cos(pos[3 * i + 2] * 0.35 + t * 0.7) * 1.2;
    geometria.attributes['position'].needsUpdate = true;
    renderer.render(cena, camera);
  };

  const medir = new ResizeObserver(() => {
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.updateProjectionMatrix();
    desenhar(0); // com movimento reduzido este é o único quadro
  });
  medir.observe(canvas);

  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    renderer.setAnimationLoop(ms => desenhar(ms / 1000 * 0.6));

  return () => {
    renderer.setAnimationLoop(null);
    medir.disconnect();
    geometria.dispose();
    material.dispose();
    renderer.dispose();
  };
}
