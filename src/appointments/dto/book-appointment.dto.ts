import { IsNotEmpty, IsUUID, Matches } from 'class-validator';

export class BookAppointmentDto {
  @IsUUID('4', { message: 'doctorId must be a valid UUID' })
  @IsNotEmpty()
  doctorId: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'date must be a valid ISO date string in YYYY-MM-DD format (e.g. 2026-06-15)',
  })
  @IsNotEmpty()
  date: string;

  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'startTime must be a valid 24-hour time string in HH:mm format (e.g. 10:00)',
  })
  @IsNotEmpty()
  startTime: string;

  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'endTime must be a valid 24-hour time string in HH:mm format (e.g. 10:15 or 11:00)',
  })
  @IsNotEmpty()
  endTime: string;
}
