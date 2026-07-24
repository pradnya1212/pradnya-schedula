import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  UseGuards,
} from '@nestjs/common';
import { PatientService } from './patient.service';
import { CreatePatientProfileDto } from './dto/create-patient-profile.dto';
import { UpdatePatientProfileDto } from './dto/update-patient-profile.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '../users/entities/user.entity';

@Controller('patient/profile')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.PATIENT)
export class PatientController {
  constructor(private readonly patientService: PatientService) {}

  @Post()
  async createProfile(
    @CurrentUser() user: { userId: string },
    @Body() createDto: CreatePatientProfileDto,
  ) {
    return this.patientService.createProfile(user.userId, createDto);
  }

  @Get()
  async getProfile(@CurrentUser() user: { userId: string }) {
    return this.patientService.getProfile(user.userId);
  }

  @Patch()
  async updateProfile(
    @CurrentUser() user: { userId: string },
    @Body() updateDto: UpdatePatientProfileDto,
  ) {
    return this.patientService.updateProfile(user.userId, updateDto);
  }
}
