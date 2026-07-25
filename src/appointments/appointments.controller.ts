import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AppointmentsService } from './appointments.service';
import { BookAppointmentDto } from './dto/book-appointment.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller()
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  // --- Patient View of Doctor Schedule (STREAM Slots vs WAVE Tokens) ---
  @Get('doctor/:doctorId/schedule')
  async getDoctorSchedule(
    @Param('doctorId') doctorId: string,
    @Query('date') date: string,
  ) {
    return this.appointmentsService.getDoctorSchedule(doctorId, date);
  }

  // --- Patient Book Appointment (STREAM or WAVE) ---
  @Post('appointments/book')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.PATIENT)
  async bookAppointment(
    @CurrentUser('userId') userId: string,
    @Body() dto: BookAppointmentDto,
  ) {
    return this.appointmentsService.bookAppointment(userId, dto);
  }

  // --- Patient Get Booked Appointments ---
  @Get('patient/appointments')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.PATIENT)
  async getPatientAppointments(@CurrentUser('userId') userId: string) {
    return this.appointmentsService.getPatientAppointments(userId);
  }
}
