import {
  IsEnum,
  IsInt,
  Min,
  Max,
  IsOptional,
} from 'class-validator';
import { SchedulingType } from '../enums/scheduling-type.enum';

export class UpdateScheduleConfigDto {
  @IsEnum(SchedulingType, {
    message: 'schedulingType must be either STREAM or WAVE',
  })
  @IsOptional()
  schedulingType?: SchedulingType;

  @IsInt({ message: 'slotDuration must be an integer (in minutes)' })
  @Min(5, { message: 'slotDuration must be at least 5 minutes' })
  @Max(180, { message: 'slotDuration cannot exceed 180 minutes' })
  @IsOptional()
  slotDuration?: number;

  @IsInt({ message: 'bufferTime must be an integer (in minutes)' })
  @Min(0, { message: 'bufferTime cannot be negative' })
  @Max(60, { message: 'bufferTime cannot exceed 60 minutes' })
  @IsOptional()
  bufferTime?: number;

  @IsInt({ message: 'maxCapacity must be an integer' })
  @Min(1, { message: 'maxCapacity must be at least 1' })
  @Max(100, { message: 'maxCapacity cannot exceed 100' })
  @IsOptional()
  maxCapacity?: number;
}
