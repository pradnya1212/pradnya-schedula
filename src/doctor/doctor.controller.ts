import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { DoctorService } from './doctor.service';
import { CreateDoctorProfileDto } from './dto/create-doctor-profile.dto';
import { UpdateDoctorProfileDto } from './dto/update-doctor-profile.dto';
import { CreateRecurringAvailabilityDto } from './dto/create-recurring-availability.dto';
import { UpdateRecurringAvailabilityDto } from './dto/update-recurring-availability.dto';
import { CreateCustomAvailabilityDto } from './dto/create-custom-availability.dto';
import { UpdateScheduleConfigDto } from './dto/update-schedule-config.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('doctor')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.DOCTOR)
export class DoctorController {
  constructor(private readonly doctorService: DoctorService) {}

  // --- Doctor Profile Endpoints ---

  @Post('profile')
  async createProfile(
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateDoctorProfileDto,
  ) {
    return this.doctorService.createProfile(userId, dto);
  }

  @Get('profile')
  async getProfile(@CurrentUser('userId') userId: string) {
    return this.doctorService.getProfile(userId);
  }

  @Patch('profile')
  async updateProfile(
    @CurrentUser('userId') userId: string,
    @Body() dto: UpdateDoctorProfileDto,
  ) {
    return this.doctorService.updateProfile(userId, dto);
  }

  // --- Doctor Schedule Configuration Endpoints (STREAM vs WAVE) ---

  @Get('schedule-config')
  async getScheduleConfig(@CurrentUser('userId') userId: string) {
    return this.doctorService.getScheduleConfig(userId);
  }

  @Post('schedule-config')
  async updateScheduleConfig(
    @CurrentUser('userId') userId: string,
    @Body() dto: UpdateScheduleConfigDto,
  ) {
    return this.doctorService.updateScheduleConfig(userId, dto);
  }

  // --- Doctor Availability Endpoints ---

  @Post('availability')
  async createRecurringAvailability(
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateRecurringAvailabilityDto,
  ) {
    return this.doctorService.createRecurringAvailability(userId, dto);
  }

  @Get('availability')
  async getRecurringAvailability(@CurrentUser('userId') userId: string) {
    return this.doctorService.getRecurringAvailability(userId);
  }

  @Patch('availability/:id')
  async updateRecurringAvailability(
    @CurrentUser('userId') userId: string,
    @Param('id') slotId: string,
    @Body() dto: UpdateRecurringAvailabilityDto,
  ) {
    return this.doctorService.updateRecurringAvailability(userId, slotId, dto);
  }

  @Delete('availability/:id')
  async deleteRecurringAvailability(
    @CurrentUser('userId') userId: string,
    @Param('id') slotId: string,
  ) {
    return this.doctorService.deleteRecurringAvailability(userId, slotId);
  }

  @Post('availability/override')
  async createCustomAvailabilityOverride(
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateCustomAvailabilityDto,
  ) {
    return this.doctorService.createCustomAvailabilityOverride(userId, dto);
  }

  @Get('availability/date')
  async getAvailabilityForDate(
    @CurrentUser('userId') userId: string,
    @Query('date') date: string,
  ) {
    return this.doctorService.getAvailabilityForDate(userId, date);
  }
}
