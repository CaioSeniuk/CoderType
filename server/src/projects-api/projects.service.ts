import { Injectable } from '@nestjs/common';
import { arquivosDoProjeto } from '../domain/project-files';
import { criarZip } from '../download';
import { importar, projects, templateZip } from '../projects';

// Nest adapter over the domain (projects.ts, download.ts): caching only, no rules of its own.
@Injectable()
export class ProjectsService {
  private lista = JSON.stringify(projects);
  private readonly zips = new Map<string, Buffer>();

  list(): string {
    return this.lista;
  }

  import(file: Buffer): string {
    importar(file);
    this.lista = JSON.stringify(projects);
    return this.lista;
  }

  template(): Buffer {
    return templateZip();
  }

  /** `segment` is the project id as it appears in the URL. */
  download(segment: string): { id: string; zip: Buffer } | undefined {
    const p = projects.find(x => encodeURIComponent(x.id) === segment);
    if (!p) return undefined;
    if (!this.zips.has(p.id)) this.zips.set(p.id, criarZip(arquivosDoProjeto(p)));
    return { id: p.id, zip: this.zips.get(p.id)! };
  }
}
