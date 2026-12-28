export type PushPlatform = 'ANDROID' | 'IOS' | 'WEB';

export interface PushDeviceToken {
  id: string;
  userId: string;
  token: string;
  platform: PushPlatform;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface PushPayload {
  title: string;
  body: string;
  data?: Record<string, string>;
}

export interface PushSendResult {
  token: string;
  success: boolean;
  error?: string;
}
