import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class UpdatePatientProfileDto {
  @IsString({ message: 'Full name must be a text string' })
  @IsOptional()
  fullName?: string;

  @IsInt({ message: 'Age must be an integer' })
  @Min(0, { message: 'Age cannot be negative' })
  @IsOptional()
  age?: number;

  @IsString({ message: 'Gender must be a text string' })
  @IsOptional()
  gender?: string;

  @IsString({ message: 'Contact details must be a text string' })
  @IsOptional()
  contactDetails?: string;

  @IsString({ message: 'Basic health info must be a text string' })
  @IsOptional()
  basicHealthInfo?: string;

  @IsString({ message: 'Health information must be a text string' })
  @IsOptional()
  healthInformation?: string;
}
