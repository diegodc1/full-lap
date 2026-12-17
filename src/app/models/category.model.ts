export interface Category {
  id: string;
  name: string;
  country: string;
  categoryShort: string;
  type: string;
  imageUrl?: string | null;
  imageUrls?: string[] | null;
  color?: string | null;
  secondaryColor?: string | null;
  officialUrls?: string[] | null;
}

export type CategoryListStatus = 'loading' | 'ready' | 'error';
