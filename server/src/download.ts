import { crc32, deflateRawSync, inflateRawSync } from 'node:zlib';

export interface Entrada {
  path: string;
  conteudo: string;
}

const MAX_ENTRADAS = 500;
const MAX_ARQUIVO = 2_000_000;

// shortcut: só lê zip comum (sem zip64, sem criptografia), método 0 ou 8; basta para o que o CoderType gera e para zips do Finder/Explorer
export function lerZip(zip: Buffer): Entrada[] {
  try {
    const fim = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
    if (fim < 0) throw new Error('zip: o arquivo não é um .zip válido');
    const total = zip.readUInt16LE(fim + 10);
    if (total > MAX_ENTRADAS) throw new Error('zip: arquivos demais (máximo ' + MAX_ENTRADAS + ')');
    let c = zip.readUInt32LE(fim + 16);
    const saida: Entrada[] = [];
    for (let i = 0; i < total; i++) {
      if (zip.readUInt32LE(c) !== 0x02014b50) throw new Error('zip: diretório corrompido');
      const metodo = zip.readUInt16LE(c + 10);
      const tam = zip.readUInt32LE(c + 20);
      const nomeLen = zip.readUInt16LE(c + 28);
      const local = zip.readUInt32LE(c + 42);
      const nome = zip.toString('utf8', c + 46, c + 46 + nomeLen);
      c += 46 + nomeLen + zip.readUInt16LE(c + 30) + zip.readUInt16LE(c + 32);
      if (nome.endsWith('/') || nome.startsWith('__MACOSX/') || nome.endsWith('.DS_Store')) continue;
      if (nome.startsWith('/') || nome.includes('\\') || nome.includes('\0') || nome.split('/').includes('..')) throw new Error('zip: caminho inválido "' + nome + '"');
      const ini = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
      const dados = zip.subarray(ini, ini + tam);
      if (metodo !== 0 && metodo !== 8) throw new Error('zip: compressão não suportada em "' + nome + '"');
      const bruto = metodo === 0 ? dados : inflateRawSync(dados, { maxOutputLength: MAX_ARQUIVO });
      if (bruto.length > MAX_ARQUIVO) throw new Error('zip: "' + nome + '" é grande demais');
      saida.push({ path: nome, conteudo: bruto.toString('utf8') });
    }
    return saida;
  } catch (e) {
    throw new Error(e instanceof Error && e.message.startsWith('zip:') ? e.message : 'zip: arquivo corrompido');
  }
}

export function arquivosDoProjeto(p: any): Entrada[] {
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

export function criarZip(entradas: Entrada[]): Buffer {
  const agora = new Date();
  const hora = (agora.getHours() << 11) | (agora.getMinutes() << 5) | (agora.getSeconds() >> 1);
  const data = ((agora.getFullYear() - 1980) << 9) | ((agora.getMonth() + 1) << 5) | agora.getDate();
  const locais: Buffer[] = [];
  const centrais: Buffer[] = [];
  let pos = 0;

  for (const e of entradas) {
    const nome = Buffer.from(e.path);
    const bruto = Buffer.from(e.conteudo);
    const comprimido = deflateRawSync(bruto);
    const crc = crc32(bruto);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(hora, 10);
    local.writeUInt16LE(data, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(comprimido.length, 18);
    local.writeUInt32LE(bruto.length, 22);
    local.writeUInt16LE(nome.length, 26);
    locais.push(local, nome, comprimido);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(hora, 12);
    central.writeUInt16LE(data, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(comprimido.length, 20);
    central.writeUInt32LE(bruto.length, 24);
    central.writeUInt16LE(nome.length, 28);
    central.writeUInt32LE(pos, 42);
    centrais.push(central, nome);

    pos += local.length + nome.length + comprimido.length;
  }

  const diretorio = Buffer.concat(centrais);
  const fim = Buffer.alloc(22);
  fim.writeUInt32LE(0x06054b50, 0);
  fim.writeUInt16LE(entradas.length, 8);
  fim.writeUInt16LE(entradas.length, 10);
  fim.writeUInt32LE(diretorio.length, 12);
  fim.writeUInt32LE(pos, 16);
  return Buffer.concat([...locais, diretorio, fim]);
}
