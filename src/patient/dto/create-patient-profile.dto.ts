import { IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

export class CreatePatientProfileDto {
  @IsString({ message: 'Full name must be a text string' })
  @IsNotEmpty({ message: 'Full name is required' })
  fullName: string;

  @IsInt({ message: 'Age must be an integer' })
  @Min(0, { message: 'Age cannot be negative' })
  @IsNotEmpty({ message: 'Age is required' })
  age: number;

  @IsString({ message: 'Gender must be a text string' })
  @IsNotEmpty({ message: 'Gender is required' })
  gender: string;

  @IsString({ message: 'Contact details must be a text string' })
  @IsNotEmpty({ message: 'Contact details are required' })
  contactDetails: string;

  @IsString({ message: 'Basic health information must be a text string' })
  @IsOptional()
  basicHealthInfo?: string;

  @IsString({ message: 'Health information must be a text string' })
  @IsOptional()
  healthInformation?: string;
}
