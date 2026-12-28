import type { ComplaintComment } from '../domain/complaint-comment';

export interface ComplaintCommentRepository {
  create(comment: ComplaintComment): Promise<ComplaintComment>;
  findByComplaintId(
    complaintId: string,
    includeInternal?: boolean,
  ): Promise<ComplaintComment[]>;
}

export class InMemoryComplaintCommentRepository
  implements ComplaintCommentRepository
{
  private readonly items: ComplaintComment[] = [];

  async create(comment: ComplaintComment): Promise<ComplaintComment> {
    const copy = { ...comment };
    this.items.push(copy);
    return { ...copy };
  }

  async findByComplaintId(
    complaintId: string,
    includeInternal = true,
  ): Promise<ComplaintComment[]> {
    return this.items
      .filter((c) => c.complaintId === complaintId && (includeInternal || !c.isInternal))
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .map((c) => ({ ...c }));
  }
}
