import type { ComplaintFeedback } from '../domain/complaint-feedback';

export interface ComplaintFeedbackRepository {
  create(feedback: ComplaintFeedback): Promise<ComplaintFeedback>;
  findByComplaintId(complaintId: string): Promise<ComplaintFeedback | null>;
  findAll(): Promise<ComplaintFeedback[]>;
}

export class InMemoryComplaintFeedbackRepository
  implements ComplaintFeedbackRepository
{
  private readonly byComplaint = new Map<string, ComplaintFeedback>();

  async create(feedback: ComplaintFeedback): Promise<ComplaintFeedback> {
    const copy = { ...feedback };
    this.byComplaint.set(copy.complaintId, copy);
    return { ...copy };
  }

  async findByComplaintId(complaintId: string): Promise<ComplaintFeedback | null> {
    const found = this.byComplaint.get(complaintId);
    return found ? { ...found } : null;
  }

  async findAll(): Promise<ComplaintFeedback[]> {
    return Array.from(this.byComplaint.values()).map((f) => ({ ...f }));
  }
}
