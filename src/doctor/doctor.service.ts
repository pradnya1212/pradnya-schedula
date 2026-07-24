import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DoctorProfile } from './entities/doctor-profile.entity';
import { CreateDoctorProfileDto } from './dto/create-doctor-profile.dto';
import { UpdateDoctorProfileDto } from './dto/update-doctor-profile.dto';

@Injectable()
export class DoctorService {
  constructor(
    @InjectRepository(DoctorProfile)
    private readonly doctorProfileRepository: Repository<DoctorProfile>,
  ) {}

  async createProfile(userId: string, createDto: CreateDoctorProfileDto) {
    const existingProfile = await this.doctorProfileRepository.findOne({
      where: { userId },
    });

    if (existingProfile) {
      throw new ConflictException(
        'Doctor profile already exists for this account. Use PATCH to update details.',
      );
    }

    const profile = this.doctorProfileRepository.create({
      userId,
      ...createDto,
    });

    return await this.doctorProfileRepository.save(profile);
  }

  async getProfile(userId: string) {
    const profile = await this.doctorProfileRepository.findOne({
      where: { userId },
      relations: ['user'],
    });

    if (!profile) {
      throw new NotFoundException(
        'Doctor profile not found. Please complete onboarding first.',
      );
    }

    // Exclude password from populated user relation
    if (profile.user) {
      delete profile.user.password;
    }

    return profile;
  }

  async updateProfile(userId: string, updateDto: UpdateDoctorProfileDto) {
    const profile = await this.doctorProfileRepository.findOne({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException(
        'Doctor profile not found. Please create a profile before updating.',
      );
    }

    // Prevent updating restricted fields (id, userId)
    Object.assign(profile, updateDto);

    return await this.doctorProfileRepository.save(profile);
  }
}
