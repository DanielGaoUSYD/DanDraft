// Body for POST /api/projects (sponsor or admin).

import { IsEnum, IsString, MaxLength, MinLength } from 'class-validator';
import { FIELD_LIMITS } from '../projects.constants';
import { DegreeType } from '../schemas/project.schema';
import { ProjectOptionalFieldsDto } from './base-project-fields.dto';

export class CreateProjectDto extends ProjectOptionalFieldsDto {
  @IsString()
  @MinLength(2)
  @MaxLength(FIELD_LIMITS.SHORT_TEXT_MAX)
  name: string;

  @IsEnum(DegreeType)
  degreeType: DegreeType;

  @IsString()
  @MinLength(1)
  @MaxLength(FIELD_LIMITS.RICH_TEXT_MAX)
  background: string;

  @IsString()
  @MinLength(1)
  @MaxLength(FIELD_LIMITS.RICH_TEXT_MAX)
  objectives: string;

  @IsString()
  @MinLength(1)
  @MaxLength(FIELD_LIMITS.RICH_TEXT_MAX)
  successMeasures: string;
}
