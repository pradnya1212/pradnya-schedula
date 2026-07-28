import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Appointment, AppointmentStatus } from './entities/appointment.entity';
import { DoctorProfile } from '../doctor/entities/doctor-profile.entity';
import { PatientProfile } from '../patient/entities/patient-profile.entity';
import { DoctorService } from '../doctor/doctor.service';
import { BookAppointmentDto } from './dto/book-appointment.dto';
import { SchedulingType } from '../doctor/enums/scheduling-type.enum';

@Injectable()
export class AppointmentsService {
  constructor(
    @InjectRepository(Appointment)
    private readonly appointmentRepo: Repository<Appointment>,
    @InjectRepository(DoctorProfile)
    private readonly doctorRepo: Repository<DoctorProfile>,
    @InjectRepository(PatientProfile)
    private readonly patientRepo: Repository<PatientProfile>,
    private readonly doctorService: DoctorService,
  ) {}

  private timeToMinutes(timeStr: string): number {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return hours * 60 + minutes;
  }

  private minutesToTime(totalMinutes: number): string {
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  }

  async getDoctorSchedule(doctorIdInput: string, dateString: string) {
    const doctor = await this.doctorRepo.findOne({
      where: [{ id: doctorIdInput }, { userId: doctorIdInput }],
    });
    if (!doctor) {
      throw new NotFoundException('Doctor not found');
    }

    const doctorId = doctor.id;

    if (!dateString || isNaN(new Date(dateString).getTime())) {
      throw new BadRequestException('Valid date query parameter (date=YYYY-MM-DD) is required');
    }

    const config = await this.doctorService.getScheduleConfigByDoctorId(doctorId);
    const availabilityData = await this.doctorService.getAvailabilityForDate(
      doctor.userId,
      dateString,
    );

    const existingAppointments = await this.appointmentRepo.find({
      where: {
        doctorId,
        date: dateString,
        status: AppointmentStatus.BOOKED,
      },
    });

    if (config.schedulingType === SchedulingType.STREAM) {
      const generatedSlots: { startTime: string; endTime: string; isBooked: boolean }[] = [];

      for (const window of availabilityData.availability) {
        if (!window.isAvailable || !window.startTime || !window.endTime) continue;

        let currentStart = this.timeToMinutes(window.startTime);
        const windowEnd = this.timeToMinutes(window.endTime);

        while (currentStart + config.slotDuration <= windowEnd) {
          const slotStartStr = this.minutesToTime(currentStart);
          const slotEndStr = this.minutesToTime(currentStart + config.slotDuration);

          const isBooked = existingAppointments.some(
            (appt) => appt.startTime === slotStartStr && appt.endTime === slotEndStr,
          );

          generatedSlots.push({
            startTime: slotStartStr,
            endTime: slotEndStr,
            isBooked,
          });

          currentStart += config.slotDuration + config.bufferTime;
        }
      }

      return {
        doctorId,
        doctorName: doctor.fullName,
        date: dateString,
        schedulingType: SchedulingType.STREAM,
        slotDuration: config.slotDuration,
        bufferTime: config.bufferTime,
        slots: generatedSlots,
      };
    } else {
      // WAVE Mode
      const bookedCount = existingAppointments.length;
      const availableCapacity = Math.max(0, config.maxCapacity - bookedCount);
      const isFull = availableCapacity === 0;

      const firstWindow = availabilityData.availability.find(
        (w) => w.isAvailable && w.startTime && w.endTime,
      );

      return {
        doctorId,
        doctorName: doctor.fullName,
        date: dateString,
        schedulingType: SchedulingType.WAVE,
        timeWindow: firstWindow
          ? { startTime: firstWindow.startTime, endTime: firstWindow.endTime }
          : null,
        maxCapacity: config.maxCapacity,
        bookedCount,
        availableCapacity,
        isFull,
      };
    }
  }

  async bookAppointment(patientUserId: string, dto: BookAppointmentDto): Promise<Appointment> {
    const patient = await this.patientRepo.findOne({ where: { userId: patientUserId } });
    if (!patient) {
      throw new NotFoundException('Patient profile not found. Please complete patient onboarding first.');
    }

    const doctor = await this.doctorRepo.findOne({
      where: [{ id: dto.doctorId }, { userId: dto.doctorId }],
    });
    if (!doctor) {
      throw new NotFoundException('Doctor not found');
    }

    const doctorId = doctor.id;

    // Past date validation
    const todayStr = new Date().toISOString().split('T')[0];
    if (dto.date < todayStr) {
      throw new BadRequestException('Cannot book appointment for a past date');
    }

    const config = await this.doctorService.getScheduleConfigByDoctorId(doctorId);

    if (config.schedulingType === SchedulingType.STREAM) {
      // STREAM Slot Booking
      const existing = await this.appointmentRepo.findOne({
        where: {
          doctorId,
          date: dto.date,
          startTime: dto.startTime,
          endTime: dto.endTime,
          status: AppointmentStatus.BOOKED,
        },
      });

      if (existing) {
        throw new ConflictException('This appointment slot is already booked');
      }

      const appointment = this.appointmentRepo.create({
        doctorId,
        patientId: patient.id,
        schedulingType: SchedulingType.STREAM,
        date: dto.date,
        startTime: dto.startTime,
        endTime: dto.endTime,
        status: AppointmentStatus.BOOKED,
      });

      return this.appointmentRepo.save(appointment);
    } else {
      // WAVE Token Booking
      const bookedAppointments = await this.appointmentRepo.find({
        where: {
          doctorId,
          date: dto.date,
          status: AppointmentStatus.BOOKED,
        },
        order: { tokenNumber: 'ASC' },
      });

      if (bookedAppointments.length >= config.maxCapacity) {
        throw new BadRequestException('Wave is at full capacity. No overbooking allowed.');
      }

      // Check if patient already booked this wave
      const alreadyBooked = bookedAppointments.some((a) => a.patientId === patient.id);
      if (alreadyBooked) {
        throw new ConflictException('You have already booked a token for this wave date.');
      }

      const nextTokenNumber = bookedAppointments.length + 1;

      const appointment = this.appointmentRepo.create({
        doctorId,
        patientId: patient.id,
        schedulingType: SchedulingType.WAVE,
        date: dto.date,
        startTime: dto.startTime,
        endTime: dto.endTime,
        tokenNumber: nextTokenNumber,
        status: AppointmentStatus.BOOKED,
      });

      return this.appointmentRepo.save(appointment);
    }
  }

  async getPatientAppointments(patientUserId: string): Promise<Appointment[]> {
    const patient = await this.patientRepo.findOne({ where: { userId: patientUserId } });
    if (!patient) {
      throw new NotFoundException('Patient profile not found');
    }

    return this.appointmentRepo.find({
      where: { patientId: patient.id },
      relations: ['doctor'],
      order: { date: 'DESC', startTime: 'ASC' },
    });
  }
}
