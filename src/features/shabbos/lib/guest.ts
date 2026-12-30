import { z } from "zod";

export const guestProfile = z.object({
  id: z.string().min(1).max(64),
  name: z.string().trim().min(1).max(120),
  phone: z.string().trim().max(40),
  allergies: z.string().trim().max(500),
  status: z.enum(["", "Single", "Dating", "Engaged", "Married", "Separated", "Divorced", "Widowed", "Other"]),
  relationships: z.string().trim().max(300),
  notes: z.string().trim().max(2000),
  visited: z.union([z.literal(""), z.iso.date()]),
  photo: z.union([z.literal(""), z.string().max(60000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/)]),
});
export type GuestProfile = z.infer<typeof guestProfile>;
export type Guest = Pick<GuestProfile, "id" | "name"> & Partial<GuestProfile> & { invited?: string };
