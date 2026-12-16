import { crc32, deflateRawSync } from 'node:zlib';

export interface Entrada {
  path: string;
  conteudo: string;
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
