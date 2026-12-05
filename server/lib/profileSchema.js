import { z } from 'zod';

// The shape of a career profile. Used to validate manual edits AND the AI parser's output,
// and to shape every profile the API returns.
const text = (max = 200) => z.string().trim().max(max).default('');

// A list of short strings: trims each entry and drops empty ones.
const list = (maxItems, maxLength = 300) =>
  z
    .array(z.string().max(maxLength))
    .max(maxItems)
    .default([])
    .transform((items) => items.map((s) => s.trim()).filter(Boolean));

export const profileSchema = z.object({
  name: text(),
  headline: text(),
  contact: z
    .object({ email: text(), phone: text(), location: text(), links: list(10) })
    .default({ email: '', phone: '', location: '', links: [] }),
  skills: list(100, 60),
  education: z
    .array(
      z.object({
        institution: text(),
        degree: text(),
        startDate: text(40),
        endDate: text(40),
        details: text(2000),
      })
    )
    .max(20)
    .default([]),
  experience: z
    .array(
      z.object({
        company: text(),
        role: text(),
        startDate: text(40),
        endDate: text(40),
        bullets: list(20, 500),
      })
    )
    .max(30)
    .default([]),
  projects: z
    .array(z.object({ name: text(), description: text(2000), tech: list(30, 60), link: text() }))
    .max(30)
    .default([]),
});

// A tailored CV: a profile plus a short professional summary written for one job.
export const contentSchema = profileSchema.extend({ summary: text(1000) });
