import "reflect-metadata";
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  PrimaryColumn,
} from "typeorm";

@Entity("projects")
export class Projects {
  @PrimaryColumn("text")
  id!: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  cover?: string;

  @Column()
  path: string;

  @CreateDateColumn()
  createdAt!: Date;

  @Column({ nullable: true })
  model?: string;
}
