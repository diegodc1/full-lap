/** Every record the admin edits can be soft-deleted and restored. */
export interface AdminRecord {
  id: string;
  deleted?: boolean;
  deletedAt?: string | null;
}

export interface DeleteResult {
  id: string;
  action: 'DELETED' | 'SOFT_DELETED';
  reason?: string;
}

export interface ApiError {
  status?: number;
  message?: string;
  retryAfterSeconds?: number;
  fieldErrors?: { field: string; message: string }[];
}

export type CategoryType = 'CAR' | 'TRUCK' | 'MOTORCYCLE' | 'KART' | 'RALLY';
export type PlatformType = 'INTERNET' | 'YOUTUBE' | 'TV';
export type SessionType = 'PRACTICE' | 'QUALIFYING' | 'SPRINT_RACE' | 'RACE';

export interface AdminCategory extends AdminRecord {
  name: string;
  categoryShort: string;
  country: string | null;
  type: CategoryType;
  visible: boolean;
  imageUrl: string | null;
  imageUrls: string[];
  color: string | null;
  secondaryColor: string | null;
  displayOrder: number;
  aiEnabled: boolean;
  officialUrls: string[];
}

export type CategoryRequest = Omit<AdminCategory, keyof AdminRecord>;

/** One API category key, from GET /api/admin/categories/keys. */
export interface CategoryKey {
  key: string;
  label: string;
  registered: boolean;
  hasOfficialReader: boolean;
}

export interface AdminCircuit extends AdminRecord {
  name: string;
  description: string | null;
  length: number | null;
  yearInauguration: number | null;
  qtdCurves: number | null;
  country: string | null;
  pathImage: string | null;
  city?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  lapRecordTime?: string | null;
  lapRecordDriver?: string | null;
  lapRecordYear?: number | null;
  lapRecordCategory?: string | null;
  infoSourceName?: string | null;
  infoSourceUrl?: string | null;
  infoUpdatedAt?: string | null;
  layoutImageUrl?: string | null;
  photoUrl?: string | null;
  photoCredit?: string | null;
  photoLicense?: string | null;
  photoSourceUrl?: string | null;
  layoutCredit?: string | null;
  layoutLicense?: string | null;
  layoutSourceUrl?: string | null;
  wikidataId?: string | null;
}

export type CircuitRequest = Omit<AdminCircuit, keyof AdminRecord>;

export type CircuitImageKind = 'layout' | 'photo';

export interface PhotoCreditRequest {
  photoCredit: string;
  photoLicense: string;
  photoSourceUrl: string | null;
}

export interface AdminTransmission extends AdminRecord {
  name: string;
  platformType: PlatformType;
  url: string | null;
  color: string | null;
}

export type TransmissionRequest = Omit<AdminTransmission, keyof AdminRecord>;

/** Related records come back as nested objects; only their id and name matter here. */
export interface Ref {
  id: string;
  name: string;
}

export interface AdminSeason extends AdminRecord {
  name: string;
  year: number;
  category: Ref | null;
}

export interface SeasonRequest {
  name: string;
  categoryId: string;
  year: number;
}

export interface AdminEvent extends AdminRecord {
  name: string;
  description: string | null;
  dateInitial: string;
  dateFinal: string;
  city: string | null;
  country: string | null;
  countryFlagCode: string | null;
  season: Ref | null;
  category: Ref | null;
  circuit: Ref | null;
  curiosity: string | null;
  youtubeVideoUrls: string[] | null;
}

export interface EventRequest {
  name: string;
  description: string | null;
  dateInitial: string;
  dateFinal: string;
  city: string | null;
  country: string | null;
  countryFlagCode: string | null;
  seasonId: string;
  categoryId: string;
  circuitId: string | null;
  curiosity: string | null;
  youtubeVideoUrls: string[];
}

export interface AdminSession extends AdminRecord {
  name: string;
  description: string | null;
  datetime: string;
  sessionType: SessionType;
  transmissions: Ref[];
}

export interface SessionRequest {
  name: string;
  description: string | null;
  datetime: string;
  sessionType: SessionType;
  eventId: string;
  transmissionIds: string[];
}

export interface AdminNews {
  title: string;
  summary: string | null;
  imageUrl: string | null;
  link: string;
  source: string | null;
  category: string | null;
  publishedAt: string | null;
}

export interface UploadedImage {
  filename: string;
  url: string;
  contentType: string;
  sizeBytes: number;
  width: number;
  height: number;
}
