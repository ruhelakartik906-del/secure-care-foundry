import approved from "./cms/testimonials.json";

export type Testimonial = { id: string; client_name: string; designation: string | null; company: string | null; city: string | null; testimonial: string; rating: number };

/**
 * Only company-supplied, real testimonials: those approved in the admin dashboard at the time the website was built.
 * The homepage shows the section only when there are at least 3. No review or rating schema is produced.
 */
export const testimonials: Testimonial[] = approved as Testimonial[];
