import { IsInt, IsNotEmpty, IsString, Min } from 'class-validator';

export class CreateDoctorProfileDto {
  @IsString({ message: 'Full name must be a text string' })
  @IsNotEmpty({ message: 'Full name is required' })
  fullName: string;

  @IsString({ message: 'Specialization must be a text string' })
  @IsNotEmpty({ message: 'Specialization is required' })
  specialization: string;

  @IsInt({ message: 'Experience must be an integer representing years of practice' })
  @Min(0, { message: 'Experience cannot be negative' })
  @IsNotEmpty({ message: 'Experience is required' })
  experience: number;

  @IsString({ message: 'Qualification must be a text string' })
  @IsNotEmpty({ message: 'Qualification is required' })
  qualification: string;

  @IsString({ message: 'Profile details must be a text string' })
  @IsNotEmpty({ message: 'Profile details are required' })
  profileDetails: string;
}
