const COMPLAINT_NUMBER_PREFIX = 'CMP-VGP';
const COMPLAINT_NUMBER_PATTERN = /^CMP-VGP-\d{4}-\d{5,}$/;

export function formatComplaintNumber(year: number, sequence: number): string {
  const padded = String(sequence).padStart(5, '0');
  return `${COMPLAINT_NUMBER_PREFIX}-${year}-${padded}`;
}

export function isValidComplaintNumber(value: string): boolean {
  return COMPLAINT_NUMBER_PATTERN.test(value);
}

export interface ComplaintNumberGenerator {
  next(now?: Date): Promise<string>;
}

export class SequentialComplaintNumberGenerator
  implements ComplaintNumberGenerator
{
  private counters = new Map<number, number>();

  async next(now: Date = new Date()): Promise<string> {
    const year = now.getUTCFullYear();
    const seq = (this.counters.get(year) ?? 0) + 1;
    this.counters.set(year, seq);
    return formatComplaintNumber(year, seq);
  }
}
