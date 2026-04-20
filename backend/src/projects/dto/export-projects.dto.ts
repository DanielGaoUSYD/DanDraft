// Query parameters for GET /api/projects/export. Reuses ListProjectsDto's filter
// shape, but adds the export format selector. Pagination fields are ignored.

import { IsEnum, IsOptional } from 'class-validator';
import { ExportFormat } from '../projects.constants';
import { ListProjectsDto } from './list-projects.dto';

export class ExportProjectsDto extends ListProjectsDto {
  @IsOptional()
  @IsEnum(ExportFormat)
  format?: ExportFormat;
}
