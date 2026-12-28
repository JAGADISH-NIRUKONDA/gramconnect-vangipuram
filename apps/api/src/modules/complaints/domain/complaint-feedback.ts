export interface ComplaintFeedback {
  id: string;
  complaintId: string;
  citizenId: string;
  rating: number; // 1 to 5
  comment?: string | null;
  createdAt: Date;
}
