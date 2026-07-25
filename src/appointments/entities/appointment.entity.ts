import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { DoctorProfile } from '../../doctor/entities/doctor-profile.entity';
import { PatientProfile } from '../../patient/entities/patient-profile.entity';
import { SchedulingType } from '../../doctor/enums/scheduling-type.enum';

export enum AppointmentStatus {
  BOOKED = 'BOOKED',
  CANCELLED = 'CANCELLED',
}

@Entity('appointments')
export class Appointment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  doctorId: string;

  @ManyToOne(() => DoctorProfile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'doctorId' })
  doctor: DoctorProfile;

  @Column()
  patientId: string;

  @ManyToOne(() => PatientProfile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'patientId' })
  patient: PatientProfile;

  @Column({ type: 'varchar' })
  schedulingType: SchedulingType;

  @Column({ type: 'date' })
  date: string; // e.g. "2026-06-15"

  @Column({ type: 'varchar', length: 10 })
  startTime: string; // e.g. "10:00"

  @Column({ type: 'varchar', length: 10 })
  endTime: string; // e.g. "10:15" or "11:00"

  @Column({ type: 'integer', nullable: true })
  tokenNumber?: number; // Assigned sequential token number for WAVE mode (1, 2, 3...)

  @Column({
    type: 'varchar',
    default: AppointmentStatus.BOOKED,
  })
  status: AppointmentStatus;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone' })
  updatedAt: Date;
}
