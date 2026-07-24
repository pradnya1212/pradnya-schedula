import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class UpdateDoctorProfileDto {
  @IsString({ message: 'Full name must be a text string' })
  @IsOptional()
  fullName?: string;

  @IsString({ message: 'Specialization must be a text string' })
  @IsOptional()
  specialization?: string;

  @IsInt({ message: 'Experience must be an integer representing years of practice' })
  @Min(0, { message: 'Experience cannot be negative' })
  @IsOptional()
  experience?: number;

  @IsString({ message: 'Qualification must be a text string' })
  @IsOptional()
  qualification?: string;

  @IsString({ message: 'Profile details must be a text string' })
  @IsOptional()
  profileDetails?: string;
}
