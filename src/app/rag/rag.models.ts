export interface RagProduct {
  name: string;
  product_code: string | null;
  availability: string;
  description: string;
  reason?: string;
  url: string;
}

export interface RagAnswer {
  products: RagProduct[];
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  text?: string;
  products?: RagProduct[];
  error?: boolean;
}
