import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { DoctorProfile } from './doctor-profile.entity';
import { SchedulingType } from '../enums/scheduling-type.enum';

@Entity('doctor_schedule_config')
export class DoctorScheduleConfig {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  doctorId: string;

  @OneToOne(() => DoctorProfile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'doctorId' })
  doctor: DoctorProfile;

  @Column({
    type: 'varchar',
    default: SchedulingType.STREAM,
  })
  schedulingType: SchedulingType;

  @Column({ type: 'integer', default: 15 })
  slotDuration: number; // Slot duration in minutes (e.g. 15)

  @Column({ type: 'integer', default: 0 })
  bufferTime: number; // Buffer time between slots in minutes (e.g. 5)

  @Column({ type: 'integer', default: 5 })
  maxCapacity: number; // Max patient capacity for WAVE mode

  @CreateDateColumn({ type: 'timestamp with time zone' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone' })
  updatedAt: Date;
}
