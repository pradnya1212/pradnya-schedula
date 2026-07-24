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

    const healthInfo = createDto.basicHealthInfo || createDto.healthInformation;

    const profile = this.patientProfileRepository.create({
      userId,
      fullName: createDto.fullName,
      age: createDto.age,
      gender: createDto.gender,
      contactDetails: createDto.contactDetails,
      basicHealthInfo: healthInfo,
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

    if (updateDto.fullName !== undefined) profile.fullName = updateDto.fullName;
    if (updateDto.age !== undefined) profile.age = updateDto.age;
    if (updateDto.gender !== undefined) profile.gender = updateDto.gender;
    if (updateDto.contactDetails !== undefined) profile.contactDetails = updateDto.contactDetails;
    
    const healthInfo = updateDto.basicHealthInfo || updateDto.healthInformation;
    if (healthInfo !== undefined) profile.basicHealthInfo = healthInfo;

    return await this.patientProfileRepository.save(profile);
  }
}
