import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const image = z.object({ src: z.string(), srcset: z.string().default(""), sizes: z.string().default(""), alt: z.string().default("") });

/** Projects (case studies). One Markdown file per entry in src/content/projects/ (the file name is the URL: /project/<file>). */
const projects = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/projects" }),
  schema: z.object({
    title: z.string(),
    /** Lower numbers come first in lists. */
    order: z.number(),
    /** Statement under "Project Details"; also the meta description. */
    overview: z.string().default(""),
    client: z.string().default(""),
    /** Two-digit year after the © (details and cards). */
    year: z.string().default(""),
    services: z.string().default(""),
    /** Tall image beside the details. */
    heroImage: image.partial().default({}),
    /** Full-width image. */
    wideImage: image.partial().default({}),
    /** Logo over the full-width image. */
    logo: image.partial().default({}),
    /** Two images at the bottom. */
    gallery: z.array(image.partial()).default([]),
    /** Logo on the cards. */
    cardLogo: image.partial().default({}),
    /** Photo on the cards. */
    cardPhoto: image.partial().default({}),
    excerpt: z.string().default(""),
    /** The image each list shows (lists use their own crops). */
    cards: z.record(z.string(), image.partial()).default({}),
    /** Entries listed at the bottom of the page: file names (empty = the next ones in order). */
    related: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { projects };
