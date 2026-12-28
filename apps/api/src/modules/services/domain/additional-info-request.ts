export interface AdditionalInfoRequest {
  id: string;
  serviceRequestId: string;
  requestedBy: string;
  message: string;
  response: string | null;
  attachmentUrls: string[];
  respondedAt: Date | null;
  createdAt: Date;
}
