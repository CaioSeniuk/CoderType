import { BadRequestException, Controller, Get, Header, HttpCode, NotFoundException, Post, Req, StreamableFile, UnsupportedMediaTypeException } from '@nestjs/common';
import { LessonError, langFrom } from '../domain/messages';
import { ProjectsService } from './projects.service';

const JSON_TYPE = 'application/json; charset=utf-8';

interface Request {
  path: string;
  body?: Buffer;
  headers: { 'accept-language'?: string; 'content-type'?: string };
}

@Controller('api')
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get('projects')
  @Header('Content-Type', JSON_TYPE)
  list(): string {
    return this.projects.list();
  }

  @Post('projects')
  @HttpCode(200)
  @Header('Content-Type', JSON_TYPE)
  import(@Req() req: Request): string {
    // CSRF: another site cannot send this type without a CORS preflight, which this server never grants.
    if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/octet-stream') {
      throw new UnsupportedMediaTypeException('Content-Type must be application/octet-stream');
    }
    try {
      return this.projects.import(req.body ?? Buffer.alloc(0));
    } catch (e) {
      // any import failure is the file's fault: 400 in the caller's language
      throw new BadRequestException(e instanceof LessonError ? e.in(langFrom(req.headers['accept-language'])) : (e as Error).message);
    }
  }

  @Get('template')
  template(): StreamableFile {
    return new StreamableFile(this.projects.template(), { type: 'application/zip', disposition: 'attachment; filename="template-desafio.zip"' });
  }

  // Matched on the raw path: a decoded param would turn a malformed %xx into 400 instead of 404.
  @Get('projects/*segment/download')
  download(@Req() req: Request): StreamableFile {
    const found = this.projects.download(/^\/api\/projects\/([^/]+)\/download$/.exec(req.path)?.[1] ?? '');
    if (!found) throw new NotFoundException('Not found');
    return new StreamableFile(found.zip, { type: 'application/zip', disposition: 'attachment; filename="' + found.id.replace(/[^\w.-]+/g, '-') + '.zip"' });
  }
}
