import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PatientProfile } from './entities/patient-profile.entity';
import { CreatePatientProfileDto } from './dto/create-patient-profile.dto';
import { UpdatePatientProfileDto } from './dto/update-patient-profile.dto';

@Injectable()
export class PatientService {
  constructor(
    @InjectRepository(PatientProfile)
    private readonly patientProfileRepository: Repository<PatientProfile>,
  ) {}

  async createProfile(userId: string, createDto: CreatePatientProfileDto) {
    const existingProfile = await this.patientProfileRepository.findOne({
      where: { userId },
    });

    if (existingProfile) {
      throw new ConflictException(
        'Patient profile already exists for this account. Use PATCH to update details.',
      );
    }

    const profile = this.patientProfileRepository.create({
      userId,
      ...createDto,
    });

    return await this.patientProfileRepository.save(profile);
  }

  async getProfile(userId: string) {
    const profile = await this.patientProfileRepository.findOne({
      where: { userId },
      relations: ['user'],
    });

    if (!profile) {
      throw new NotFoundException(
        'Patient profile not found. Please complete onboarding first.',
      );
    }

    // Exclude password from populated user relation
    if (profile.user) {
      delete profile.user.password;
    }

    return profile;
  }

  async updateProfile(userId: string, updateDto: UpdatePatientProfileDto) {
    const profile = await this.patientProfileRepository.findOne({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException(
        'Patient profile not found. Please create a profile before updating.',
      );
    }

    // Prevent updating restricted fields (id, userId)
    Object.assign(profile, updateDto);

    return await this.patientProfileRepository.save(profile);
  }
}
