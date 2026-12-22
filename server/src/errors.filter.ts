import { ArgumentsHost, Catch, ExceptionFilter, HttpException, NotFoundException } from '@nestjs/common';
import { LessonError, langFrom } from './domain/messages';

export const MAX_ZIP = 5_000_000;

interface Response {
  status(code: number): Response;
  type(value: string): Response;
  send(body: string): void;
}

// The front end shows the error body as is, so every error is plain text, never Nest's JSON.
@Catch()
export class AllErrorsFilter implements ExceptionFilter {
  catch(e: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const res = http.getResponse<Response>();
    const bruto = e as { status?: number; message?: string };
    let status = e instanceof HttpException ? e.getStatus() : bruto.status ?? 500;
    let texto = status < 500 ? bruto.message ?? '' : 'Internal server error';
    if (status === 413) { // the body parser's limit
      status = 400;
      texto = new LessonError('', 'tooBig', { mb: MAX_ZIP / 1_000_000 }).in(langFrom(http.getRequest().headers['accept-language']));
    } else if (e instanceof NotFoundException || texto.startsWith('Failed to decode param')) {
      status = 404; // unknown route, or a malformed %xx in the URL
      texto = 'Not found';
    }
    if (status >= 500) console.error(e);
    res.status(status).type('text/plain; charset=utf-8').send(texto);
  }
}
