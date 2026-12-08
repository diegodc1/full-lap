export interface Circuit {
  id?: string;
  name: string;
  description: string;
  length: number;
  yearInauguration: number;
  qtdCurves: number;
  country: string;
  pathImage: string;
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
}
