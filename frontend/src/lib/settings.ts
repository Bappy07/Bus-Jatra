import connectDB from "@/lib/mongodb";
import SystemSetting from "@/models/SystemSetting";

export type PlatformSettings = {
  holdMinutes: number;
  bookingWindowMinutes: number;
  cancellationHours: number;
  fullRefundHours: number;
  supportPhone: string;
  supportEmail: string;
  maintenanceMode: boolean;
};

const DEFAULTS: PlatformSettings = {
  holdMinutes: 10,
  bookingWindowMinutes: 30,
  cancellationHours: 4,
  fullRefundHours: 24,
  supportPhone: "",
  supportEmail: "",
  maintenanceMode: false,
};

export async function getSettings(): Promise<PlatformSettings> {
  try {
    await connectDB();
    const docs = await SystemSetting.find().lean();
    const map = new Map(docs.map((d) => [d.key, d.value]));
    const num = (key: keyof PlatformSettings, fallback: number) => {
      const raw = map.get(key);
      const parsed = raw === undefined ? NaN : Number(raw);
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
    };
    return {
      holdMinutes: num("holdMinutes", DEFAULTS.holdMinutes),
      bookingWindowMinutes: num("bookingWindowMinutes", DEFAULTS.bookingWindowMinutes),
      cancellationHours: num("cancellationHours", DEFAULTS.cancellationHours),
      fullRefundHours: num("fullRefundHours", DEFAULTS.fullRefundHours),
      supportPhone: map.get("supportPhone") ?? DEFAULTS.supportPhone,
      supportEmail: map.get("supportEmail") ?? DEFAULTS.supportEmail,
      maintenanceMode: map.get("maintenanceMode") === "true",
    };
  } catch {
    return { ...DEFAULTS };
  }
}

export const DEFAULT_SETTINGS = DEFAULTS;
