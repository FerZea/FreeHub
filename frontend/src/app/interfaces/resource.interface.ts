export interface NamedItem {
  id: string;
  name: string;
}

export interface ResourceInput {
  title: string;
  url: string;
  categoryId: string;
  resourceTypeId: string;
  tagIds: string[];
  description: string;
  imageUrl: string;
}

export interface Resource {
  id: string;
  title: string;
  url: string;
  description: string | null;
  category: NamedItem;
  resourceType: NamedItem;
  tags: NamedItem[];
  imageUrl: string | null;
  author: NamedItem | null;
  createdAt: string;
}
