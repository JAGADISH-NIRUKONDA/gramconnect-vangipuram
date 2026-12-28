export type CommentAuthorRole = 'CITIZEN' | 'STAFF' | 'SECRETARY' | 'ADMIN';

export interface ComplaintComment {
  id: string;
  complaintId: string;
  authorId: string;
  authorRole: CommentAuthorRole;
  body: string;
  isInternal: boolean;
  createdAt: Date;
}
