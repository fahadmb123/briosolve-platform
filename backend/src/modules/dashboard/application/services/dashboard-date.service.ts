export class DashboardDateService {
  static toIsoString(val: unknown): string {
    if (!val) return new Date().toISOString();
    if (typeof val === "object" && val !== null && "epochMilliseconds" in val) {
      return new Date(Number(val.epochMilliseconds)).toISOString();
    }
    if (val instanceof Date) return val.toISOString();
    try {
      return new Date(val as string | number | Date).toISOString();
    } catch {
      return new Date().toISOString();
    }
  }

  static toDateObj(val: unknown): Date {
    if (!val) return new Date();
    if (typeof val === "object" && val !== null && "epochMilliseconds" in val) {
      return new Date(Number(val.epochMilliseconds));
    }
    if (val instanceof Date) return val;
    try {
      return new Date(val as string | number | Date);
    } catch {
      return new Date();
    }
  }
}

export const toIsoString = DashboardDateService.toIsoString;
export const toDateObj = DashboardDateService.toDateObj;
