import type { ComplaintHistoryEntry } from '../domain/complaint-history';
import type { ComplaintHistoryRepository } from '../infrastructure/complaint-history.repository';
import type { ComplaintRepository } from '../infrastructure/complaint.repository';
import { NotFoundError } from './add-complaint-attachment.usecase';

export class GetComplaintHistoryUseCase {
  constructor(
    private readonly complaintRepo: ComplaintRepository,
    private readonly historyRepo: ComplaintHistoryRepository,
  ) {}

  async execute(complaintId: string): Promise<ComplaintHistoryEntry[]> {
    const complaint = await this.complaintRepo.findById(complaintId);
    if (!complaint) throw new NotFoundError('Complaint not found.');
    return this.historyRepo.findByComplaintId(complaint.id);
  }
}
