import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DoctorProfile } from './entities/doctor-profile.entity';
import { RecurringAvailability } from './entities/recurring-availability.entity';
import { CustomAvailability } from './entities/custom-availability.entity';
import { DoctorScheduleConfig } from './entities/doctor-schedule-config.entity';
import { CreateDoctorProfileDto } from './dto/create-doctor-profile.dto';
import { UpdateDoctorProfileDto } from './dto/update-doctor-profile.dto';
import { CreateRecurringAvailabilityDto } from './dto/create-recurring-availability.dto';
import { UpdateRecurringAvailabilityDto } from './dto/update-recurring-availability.dto';
import { CreateCustomAvailabilityDto } from './dto/create-custom-availability.dto';
import { UpdateScheduleConfigDto } from './dto/update-schedule-config.dto';
import { DayOfWeek } from './enums/day-of-week.enum';
import { SchedulingType } from './enums/scheduling-type.enum';

@Injectable()
export class DoctorService {
  constructor(
    @InjectRepository(DoctorProfile)
    private readonly doctorRepository: Repository<DoctorProfile>,
    @InjectRepository(RecurringAvailability)
    private readonly recurringRepo: Repository<RecurringAvailability>,
    @InjectRepository(CustomAvailability)
    private readonly customRepo: Repository<CustomAvailability>,
    @InjectRepository(DoctorScheduleConfig)
    private readonly configRepo: Repository<DoctorScheduleConfig>,
  ) {}

  // --- Doctor Profile CRUD ---

  async createProfile(userId: string, dto: CreateDoctorProfileDto): Promise<DoctorProfile> {
    const existing = await this.doctorRepository.findOne({ where: { userId } });
    if (existing) {
      throw new ConflictException('Doctor profile already exists for this user');
    }

    const profile = this.doctorRepository.create({
      userId,
      ...dto,
    });

    const savedProfile = await this.doctorRepository.save(profile);

    // Initialize default schedule configuration for Doctor
    await this.getScheduleConfigByDoctorId(savedProfile.id);

    return savedProfile;
  }

  async getProfile(userId: string): Promise<DoctorProfile> {
    const profile = await this.doctorRepository.findOne({ where: { userId } });
    if (!profile) {
      throw new NotFoundException('Doctor profile not found. Please complete profile onboarding first.');
    }
    return profile;
  }

  async updateProfile(userId: string, dto: UpdateDoctorProfileDto): Promise<DoctorProfile> {
    const profile = await this.getProfile(userId);
    Object.assign(profile, dto);
    return this.doctorRepository.save(profile);
  }

  // --- Doctor Schedule Config Management ---

  async getScheduleConfigByDoctorId(doctorIdInput: string): Promise<DoctorScheduleConfig> {
    let doctor = await this.doctorRepository.findOne({
      where: [{ id: doctorIdInput }, { userId: doctorIdInput }],
    });
    const doctorId = doctor ? doctor.id : doctorIdInput;

    let config = await this.configRepo.findOne({ where: { doctorId } });
    if (!config) {
      config = this.configRepo.create({
        doctorId,
        schedulingType: SchedulingType.STREAM,
        slotDuration: 15,
        bufferTime: 0,
        maxCapacity: 5,
      });
      config = await this.configRepo.save(config);
    }
    return config;
  }

  private formatScheduleConfigResponse(config: DoctorScheduleConfig) {
    if (config.schedulingType === SchedulingType.STREAM) {
      return {
        id: config.id,
        doctorId: config.doctorId,
        schedulingType: SchedulingType.STREAM,
        slotDuration: config.slotDuration,
        bufferTime: config.bufferTime,
        createdAt: config.createdAt,
        updatedAt: config.updatedAt,
      };
    } else {
      return {
        id: config.id,
        doctorId: config.doctorId,
        schedulingType: SchedulingType.WAVE,
        maxCapacity: config.maxCapacity,
        createdAt: config.createdAt,
        updatedAt: config.updatedAt,
      };
    }
  }

  async getScheduleConfig(userId: string) {
    const doctor = await this.getProfile(userId);
    const config = await this.getScheduleConfigByDoctorId(doctor.id);
    return this.formatScheduleConfigResponse(config);
  }

  async updateScheduleConfig(
    userId: string,
    dto: UpdateScheduleConfigDto,
  ) {
    const doctor = await this.getProfile(userId);
    let config = await this.getScheduleConfigByDoctorId(doctor.id);

    if (dto.schedulingType) config.schedulingType = dto.schedulingType;
    if (dto.slotDuration !== undefined) config.slotDuration = dto.slotDuration;
    if (dto.bufferTime !== undefined) config.bufferTime = dto.bufferTime;
    if (dto.maxCapacity !== undefined) config.maxCapacity = dto.maxCapacity;

    const saved = await this.configRepo.save(config);
    return this.formatScheduleConfigResponse(saved);
  }

  // --- Helper Methods ---

  private timeToMinutes(timeStr: string): number {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return hours * 60 + minutes;
  }

  private minutesToTime(totalMinutes: number): string {
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  }

  private validateTimeRange(startTime: string, endTime: string): void {
    const startMin = this.timeToMinutes(startTime);
    const endMin = this.timeToMinutes(endTime);
    if (startMin >= endMin) {
      throw new BadRequestException(
        `Invalid time range: startTime (${startTime}) must be earlier than endTime (${endTime})`,
      );
    }
  }

  private checkSlotOverlap(
    slots: { startTime: string; endTime: string }[],
    newStart: string,
    newEnd: string,
    ignoreId?: string,
  ): void {
    const newStartMin = this.timeToMinutes(newStart);
    const newEndMin = this.timeToMinutes(newEnd);

    for (const slot of slots) {
      if (ignoreId && (slot as any).id === ignoreId) continue;
      const existStartMin = this.timeToMinutes(slot.startTime);
      const existEndMin = this.timeToMinutes(slot.endTime);

      if (newStartMin < existEndMin && existStartMin < newEndMin) {
        throw new BadRequestException(
          `Time slot (${newStart} - ${newEnd}) overlaps with an existing slot (${slot.startTime} - ${slot.endTime})`,
        );
      }
    }
  }

  // --- Recurring Availability Methods ---

  async createRecurringAvailability(
    userId: string,
    dto: CreateRecurringAvailabilityDto,
  ): Promise<RecurringAvailability> {
    const doctor = await this.getProfile(userId);
    this.validateTimeRange(dto.startTime, dto.endTime);

    const existingSlots = await this.recurringRepo.find({
      where: { doctorId: doctor.id, dayOfWeek: dto.dayOfWeek },
    });

    this.checkSlotOverlap(existingSlots, dto.startTime, dto.endTime);

    const slot = this.recurringRepo.create({
      doctorId: doctor.id,
      dayOfWeek: dto.dayOfWeek,
      startTime: dto.startTime,
      endTime: dto.endTime,
      isAvailable: dto.isAvailable ?? true,
    });

    return this.recurringRepo.save(slot);
  }

  async getRecurringAvailability(userId: string): Promise<RecurringAvailability[]> {
    const doctor = await this.getProfile(userId);
    return this.recurringRepo.find({
      where: { doctorId: doctor.id },
      order: { dayOfWeek: 'ASC', startTime: 'ASC' },
    });
  }

  async updateRecurringAvailability(
    userId: string,
    slotId: string,
    dto: UpdateRecurringAvailabilityDto,
  ): Promise<RecurringAvailability> {
    const doctor = await this.getProfile(userId);

    const slot = await this.recurringRepo.findOne({
      where: { id: slotId, doctorId: doctor.id },
    });
    if (!slot) {
      throw new NotFoundException('Recurring availability slot not found');
    }

    const dayOfWeek = dto.dayOfWeek || slot.dayOfWeek;
    const startTime = dto.startTime || slot.startTime;
    const endTime = dto.endTime || slot.endTime;

    this.validateTimeRange(startTime, endTime);

    const existingSlots = await this.recurringRepo.find({
      where: { doctorId: doctor.id, dayOfWeek },
    });

    this.checkSlotOverlap(existingSlots, startTime, endTime, slotId);

    slot.dayOfWeek = dayOfWeek;
    slot.startTime = startTime;
    slot.endTime = endTime;
    if (dto.isAvailable !== undefined) slot.isAvailable = dto.isAvailable;

    return this.recurringRepo.save(slot);
  }

  async deleteRecurringAvailability(userId: string, slotId: string): Promise<{ message: string }> {
    const doctor = await this.getProfile(userId);
    const slot = await this.recurringRepo.findOne({
      where: { id: slotId, doctorId: doctor.id },
    });
    if (!slot) {
      throw new NotFoundException('Recurring availability slot not found');
    }

    await this.recurringRepo.remove(slot);
    return { message: 'Recurring availability slot deleted successfully' };
  }

  // --- Custom Availability Override Methods ---

  async createCustomAvailabilityOverride(
    userId: string,
    dto: CreateCustomAvailabilityDto,
  ): Promise<CustomAvailability> {
    const doctor = await this.getProfile(userId);

    const dateObj = new Date(dto.date);
    if (isNaN(dateObj.getTime())) {
      throw new BadRequestException('Invalid date format. Expected YYYY-MM-DD');
    }

    if (dto.isAvailable !== false && dto.startTime && dto.endTime) {
      this.validateTimeRange(dto.startTime, dto.endTime);

      const existingCustom = await this.customRepo.find({
        where: { doctorId: doctor.id, date: dto.date, isAvailable: true },
      });

      const validCustomSlots = existingCustom.filter(
        (s) => s.startTime && s.endTime,
      ) as { startTime: string; endTime: string }[];

      this.checkSlotOverlap(validCustomSlots, dto.startTime, dto.endTime);
    }

    const customSlot = this.customRepo.create({
      doctorId: doctor.id,
      date: dto.date,
      startTime: dto.startTime,
      endTime: dto.endTime,
      isAvailable: dto.isAvailable ?? true,
      reason: dto.reason,
    });

    return this.customRepo.save(customSlot);
  }

  async getAvailabilityForDate(
    userId: string,
    dateString: string,
  ): Promise<{
    date: string;
    dayOfWeek: DayOfWeek;
    isCustomOverride: boolean;
    availability: any[];
  }> {
    const doctor = await this.getProfile(userId);

    if (!dateString || isNaN(new Date(dateString).getTime())) {
      throw new BadRequestException('Valid date query parameter (date=YYYY-MM-DD) is required');
    }

    const dateObj = new Date(dateString);
    const dayIndex = dateObj.getDay();
    const daysMap: DayOfWeek[] = [
      DayOfWeek.SUNDAY,
      DayOfWeek.MONDAY,
      DayOfWeek.TUESDAY,
      DayOfWeek.WEDNESDAY,
      DayOfWeek.THURSDAY,
      DayOfWeek.FRIDAY,
      DayOfWeek.SATURDAY,
    ];
    const dayOfWeek = daysMap[dayIndex];

    const customOverrides = await this.customRepo.find({
      where: { doctorId: doctor.id, date: dateString },
      order: { startTime: 'ASC' },
    });

    if (customOverrides.length > 0) {
      return {
        date: dateString,
        dayOfWeek,
        isCustomOverride: true,
        availability: customOverrides,
      };
    }

    const recurringSlots = await this.recurringRepo.find({
      where: { doctorId: doctor.id, dayOfWeek },
      order: { startTime: 'ASC' },
    });

    return {
      date: dateString,
      dayOfWeek,
      isCustomOverride: false,
      availability: recurringSlots,
    };
  }
}
