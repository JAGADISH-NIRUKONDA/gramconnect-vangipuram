import type { Complaint } from '../domain/complaint.entity';

export interface ComplaintRepository {
  create(complaint: Complaint): Promise<Complaint>;
  update(complaint: Complaint): Promise<Complaint>;
  findById(id: string): Promise<Complaint | null>;
  findByNumber(complaintNumber: string): Promise<Complaint | null>;
  findAll(): Promise<Complaint[]>;
}

export class InMemoryComplaintRepository implements ComplaintRepository {
  private readonly items = new Map<string, Complaint>();

  async create(complaint: Complaint): Promise<Complaint> {
    this.items.set(complaint.id, { ...complaint });
    return { ...complaint };
  }

  async update(complaint: Complaint): Promise<Complaint> {
    this.items.set(complaint.id, { ...complaint });
    return { ...complaint };
  }

  async findById(id: string): Promise<Complaint | null> {
    const found = this.items.get(id);
    return found ? { ...found } : null;
  }

  async findByNumber(complaintNumber: string): Promise<Complaint | null> {
    for (const item of this.items.values()) {
      if (item.complaintNumber === complaintNumber) return { ...item };
    }
    return null;
  }

  async findAll(): Promise<Complaint[]> {
    return Array.from(this.items.values()).map((c) => ({ ...c }));
  }
}
