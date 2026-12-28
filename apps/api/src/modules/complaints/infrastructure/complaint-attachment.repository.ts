import type { ComplaintAttachment } from '../domain/complaint-attachment';

export interface ComplaintAttachmentRepository {
  create(attachment: ComplaintAttachment): Promise<ComplaintAttachment>;
  findByComplaintId(complaintId: string): Promise<ComplaintAttachment[]>;
  countByComplaintId(complaintId: string): Promise<number>;
}

export class InMemoryComplaintAttachmentRepository
  implements ComplaintAttachmentRepository
{
  private readonly items: ComplaintAttachment[] = [];

  async create(attachment: ComplaintAttachment): Promise<ComplaintAttachment> {
    const copy = { ...attachment };
    this.items.push(copy);
    return { ...copy };
  }

  async findByComplaintId(complaintId: string): Promise<ComplaintAttachment[]> {
    return this.items
      .filter((a) => a.complaintId === complaintId)
      .map((a) => ({ ...a }));
  }

  async countByComplaintId(complaintId: string): Promise<number> {
    return this.items.filter((a) => a.complaintId === complaintId).length;
  }
}
