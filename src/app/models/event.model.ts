import { Category } from "./category.model";
import { Circuit } from "./circuit.model";
import { Season } from "./season.model";
import { Session, SessionRes } from "./session.model";
import { Transmission } from "./transmission.model";

export interface RaceEvent {
  id: string;
  name: string;
  description: string;
  dateInitial: string;
  dateFinal: string;
  city: string;
  country: string;
  countryFlagCode: string;
  stateCode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  approximate?: boolean | null;
  season?: Season;
  category?: Category;
  circuit?: Circuit;
  youtubeVideoUrls?: string[];
  curiosity?: string;
  slug?: string;
  result?: RaceResult | null;
}

export interface RacePlacing {
  position: number;
  driver: string;
  team?: string;
}

export interface RaceResult {
  winner?: RacePlacing;
  podium?: RacePlacing[];
  pole?: RacePlacing;
  fastestLap?: { driver: string; time?: string };
  laps?: number;
  winnerTime?: string;
  source?: { name?: string; url?: string };
}

export interface RaceEventRequest {
  name: string;
  description: string;
  dateInitial: string;
  dateFinal: string;
  city: string;
  country: string;
  seasonId: string;
  categoryId: string;
  circuitId: string;
  transmissionId: string
}

export interface RaceWeekEventRes {
  id: string;
  name: string;
  description: string;
  dateInitial: Date;
  dateFinal: Date;
  city: string;
  country: string;
  countryFlagCode: string;
  seasonName: string;
  category: Category;
  circuitName: string;
  circuitDescription: string;
  slug: string;
  curiosity: string;
  session: Session[];
  sessions?: SessionRes[];
}

export interface EventsCalendar {
  dateInic: Date,
  dateFinal: Date,
  events: EventCalendarResponse[]
}

export interface EventCalendarResponse {
  id: string;
  slug: string;
  name: string;
  description: string;
  dateInitial: string;
  dateFinal: string;
  city: string;
  country: string;
  seasonName: string;
  categoryName: string;
  circuitName: string;
  categoryShort: string;
}