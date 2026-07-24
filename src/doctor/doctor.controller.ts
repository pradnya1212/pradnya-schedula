import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  UseGuards,
} from '@nestjs/common';
import { DoctorService } from './doctor.service';
import { CreateDoctorProfileDto } from './dto/create-doctor-profile.dto';
import { UpdateDoctorProfileDto } from './dto/update-doctor-profile.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '../users/entities/user.entity';

@Controller('doctor/profile')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.DOCTOR)
export class DoctorController {
  constructor(private readonly doctorService: DoctorService) {}

  @Post()
  async createProfile(
    @CurrentUser() user: { userId: string },
    @Body() createDto: CreateDoctorProfileDto,
  ) {
    return this.doctorService.createProfile(user.userId, createDto);
  }

  @Get()
  async getProfile(@CurrentUser() user: { userId: string }) {
    return this.doctorService.getProfile(user.userId);
  }

  @Patch()
  async updateProfile(
    @CurrentUser() user: { userId: string },
    @Body() updateDto: UpdateDoctorProfileDto,
  ) {
    return this.doctorService.updateProfile(user.userId, updateDto);
  }
}
