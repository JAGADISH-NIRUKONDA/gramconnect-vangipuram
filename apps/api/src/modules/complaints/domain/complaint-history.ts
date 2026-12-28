export type ComplaintHistoryAction =
  | 'CREATED'
  | 'ASSIGNED'
  | 'REASSIGNED'
  | 'STATUS_CHANGED'
  | 'PRIORITY_CHANGED'
  | 'ESCALATED'
  | 'COMMENT_ADDED'
  | 'ATTACHMENT_ADDED'
  | 'FEEDBACK_SUBMITTED';

export interface ComplaintHistoryEntry {
  id: string;
  complaintId: string;
  action: ComplaintHistoryAction;
  actorId: string;
  fromValue?: string | null;
  toValue?: string | null;
  note?: string | null;
  createdAt: Date;
}
