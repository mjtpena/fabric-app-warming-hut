import { AppMarker } from './AppMarker.js';
import { Assignment } from './Assignment.js';
import { Crew } from './Crew.js';
import { Job } from './Job.js';
import { Person } from './Person.js';
import { WarmupLog } from './WarmupLog.js';
import { WeatherHour } from './WeatherHour.js';

export type AppSchema = {
  Person: Person;
  AppMarker: AppMarker;
  Crew: Crew;
  Job: Job;
  WeatherHour: WeatherHour;
  Assignment: Assignment;
  WarmupLog: WarmupLog;
};

export const schema = [Person, AppMarker, Crew, Job, WeatherHour, Assignment, WarmupLog];
