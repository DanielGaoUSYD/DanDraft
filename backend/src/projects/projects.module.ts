// ProjectsModule wires the Project, Counter and Vote schemas together with
// the controller and service. Depends on the shared auth and email modules.

import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthSharedModule } from '../common/auth/auth-shared.module';
import { UsersModule } from '../users/users.module';
import { ProjectsController } from './projects.controller';
import { ProjectsService } from './projects.service';
import { Counter, CounterSchema } from './schemas/counter.schema';
import { Project, ProjectSchema } from './schemas/project.schema';
import { Vote, VoteSchema } from './schemas/vote.schema';

@Module({
  imports: [
    AuthSharedModule,
    // UsersModule exposes UsersService so the approve-guest flow can
    // auto-provision a sponsor account from the guest contact email.
    UsersModule,
    MongooseModule.forFeature([
      { name: Project.name, schema: ProjectSchema },
      { name: Counter.name, schema: CounterSchema },
      { name: Vote.name, schema: VoteSchema },
    ]),
  ],
  controllers: [ProjectsController],
  providers: [ProjectsService],
  exports: [ProjectsService],
})
export class ProjectsModule {}
