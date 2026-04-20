// Bundles the Data Explorer controller/service. Pulls AuthSharedModule
// so JwtAuthGuard / RolesGuard resolve their JwtService dependency.

import { Module } from '@nestjs/common';
import { AuthSharedModule } from '../../common/auth/auth-shared.module';
import { AdminExplorerController } from './admin-explorer.controller';
import { AdminExplorerService } from './admin-explorer.service';

@Module({
  imports: [AuthSharedModule],
  controllers: [AdminExplorerController],
  providers: [AdminExplorerService],
})
export class AdminExplorerModule {}
