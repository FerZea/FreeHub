import { NamedItem } from './resource.interface';

export interface Comment {
  id: string;
  resourceId: string;
  author: NamedItem | null;
  text: string;
  createdAt: string;
}
