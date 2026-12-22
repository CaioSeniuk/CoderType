import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { AllErrorsFilter, MAX_ZIP } from './errors.filter';
import { staticFiles } from './static';

async function main(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false, logger: ['error', 'warn'] });
  app.disable('x-powered-by');
  app.use(staticFiles);
  // Every body is a project file, whatever its Content-Type says.
  app.useBodyParser('raw', { type: () => true, limit: MAX_ZIP });
  app.useGlobalFilters(new AllErrorsFilter());
  const porta = Number(process.env.PORT) || 3000;
  await app.listen(porta);
  console.log('CoderType on http://localhost:' + porta);
}
void main();
