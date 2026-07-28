import {
  IsEnum,
  Matches,
  IsBoolean,
  IsOptional,
} from 'class-validator';
import { DayOfWeek } from '../enums/day-of-week.enum';

export class UpdateRecurringAvailabilityDto {
  @IsEnum(DayOfWeek, {
    message: 'dayOfWeek must be one of: MONDAY, TUESDAY, WEDNESDAY, THURSDAY, FRIDAY, SATURDAY, SUNDAY',
  })
  @IsOptional()
  dayOfWeek?: DayOfWeek;

  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'startTime must be a valid 24-hour time string in HH:mm format (e.g. 10:00)',
  })
  @IsOptional()
  startTime?: string;

  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'endTime must be a valid 24-hour time string in HH:mm format (e.g. 13:00)',
  })
  @IsOptional()
  endTime?: string;

  @IsBoolean()
  @IsOptional()
  isAvailable?: boolean;
}
