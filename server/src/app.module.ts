import { Module } from '@nestjs/common';
import { ProjectsModule } from './projects-api/projects.module';

@Module({ imports: [ProjectsModule] })
export class AppModule {}
