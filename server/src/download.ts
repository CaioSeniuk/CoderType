import { crc32, deflateRawSync, inflateRawSync } from 'node:zlib';

export interface ZipEntry {
  path: string;
  conteudo: string;
}

const MAX_ENTRADAS = 500;
const MAX_TOTAL = 10_000_000; // descompactado; limita zip bomb (zip pequeno que vira GB)

// shortcut: só lê zip comum (sem zip64, sem criptografia), método 0 ou 8 (outro cai em "corrompido"); basta para o que o CoderType gera e para zips do Finder/Explorer
// segurança: caminho que sai da pasta recusa o zip inteiro; devolve true para pular (pasta e lixo do Finder)
function pularOuRecusar(nome: string): boolean {
  if (nome.startsWith('/') || nome.includes('\\') || nome.includes('\0') || nome.split('/').includes('..')) throw new Error('zip: caminho inválido "' + nome + '"');
  return nome.endsWith('/') || /(^|\/)(__MACOSX\/|\.DS_Store$)/.test(nome);
}

export function lerZip(zip: Buffer): ZipEntry[] {
  try {
    const fim = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
    if (fim < 0) throw new Error('zip: o arquivo não é um .zip válido');
    const total = zip.readUInt16LE(fim + 10);
    if (total > MAX_ENTRADAS) throw new Error('zip: arquivos demais (máximo ' + MAX_ENTRADAS + ')');
    let c = zip.readUInt32LE(fim + 16);
    const saida: ZipEntry[] = [];
    let restante = MAX_TOTAL;
    for (let i = 0; i < total; i++) {
      if (zip.readUInt32LE(c) !== 0x02014b50) throw new Error('zip: diretório corrompido');
      const metodo = zip.readUInt16LE(c + 10);
      const tam = zip.readUInt32LE(c + 20);
      const nomeLen = zip.readUInt16LE(c + 28);
      const local = zip.readUInt32LE(c + 42);
      const nome = zip.toString('utf8', c + 46, c + 46 + nomeLen);
      c += 46 + nomeLen + zip.readUInt16LE(c + 30) + zip.readUInt16LE(c + 32);
      if (pularOuRecusar(nome)) continue;
      const ini = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
      const dados = zip.subarray(ini, ini + tam);
      const bruto = metodo === 0 ? dados : inflateRawSync(dados, { maxOutputLength: Math.max(restante, 1) });
      restante -= bruto.length;
      if (restante < 0) throw new Error('zip: o conteúdo passa de ' + MAX_TOTAL / 1_000_000 + ' MB descompactado');
      saida.push({ path: nome, conteudo: bruto.toString('utf8') });
    }
    return saida;
  } catch (e) {
    throw new Error(e instanceof Error && e.message.startsWith('zip:') ? e.message : 'zip: arquivo corrompido ou grande demais');
  }
}

export function arquivosDoProjeto(p: any): ZipEntry[] {
  const arquivos = new Map<string, string>();
  for (const f of p.base ?? []) arquivos.set(f.path, f.code);
  const maior = Math.max(...p.stacks.map((s: any) => s.steps.length));
  for (let i = 0; i < maior; i++) {
    for (const s of p.stacks) {
      for (const f of s.steps[i]?.files ?? []) {
        if (f.path.includes('/')) arquivos.set(f.path, f.code + '\n');
      }
    }
  }
  return [...arquivos].map(([path, conteudo]) => ({ path, conteudo })).sort((a, b) => a.path.localeCompare(b.path));
}

type Campo = [deslocamento: number, bytes: 2 | 4, valor: number];

const registro = (tam: number, campos: Campo[]) => {
  const b = Buffer.alloc(tam);
  for (const [o, n, v] of campos) n === 4 ? b.writeUInt32LE(v, o) : b.writeUInt16LE(v, o);
  return b;
};

export function criarZip(entradas: ZipEntry[]): Buffer {
  const hora = 0, data = 0x21; // 1980-01-01: data fixa, o zip é igual a cada download
  const locais: Buffer[] = [];
  const centrais: Buffer[] = [];
  let pos = 0;

  for (const e of entradas) {
    const nome = Buffer.from(e.path);
    const bruto = Buffer.from(e.conteudo);
    const comprimido = deflateRawSync(bruto);
    const crc = crc32(bruto);

    // campos em comum; no cabeçalho central eles ficam 2 bytes adiante (d = 2)
    const campos = (d: number): Campo[] => [[d + 6, 2, 0x0800], [d + 8, 2, 8], [d + 10, 2, hora], [d + 12, 2, data],
      [d + 14, 4, crc], [d + 18, 4, comprimido.length], [d + 22, 4, bruto.length], [d + 26, 2, nome.length]];
    const local = registro(30, [[0, 4, 0x04034b50], [4, 2, 20], ...campos(0)]);
    locais.push(local, nome, comprimido);
    centrais.push(registro(46, [[0, 4, 0x02014b50], [4, 2, 20], [6, 2, 20], ...campos(2), [42, 4, pos]]), nome);

    pos += local.length + nome.length + comprimido.length;
  }

  const diretorio = Buffer.concat(centrais);
  const fim = registro(22, [[0, 4, 0x06054b50], [8, 2, entradas.length], [10, 2, entradas.length], [12, 4, diretorio.length], [16, 4, pos]]);
  return Buffer.concat([...locais, diretorio, fim]);
}
