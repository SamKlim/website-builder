/**
 * Subject landing pages (/subjects/<slug>). Page copy lives in the v3 bodies
 * (src/components/v3/generated); this file only carries routing and SEO metadata.
 */
type SubjectSlug = "maths" | "english";

type SubjectPage = {
  slug: SubjectSlug;
  metaTitle: string;
  metaDescription: string;
};

export const SUBJECT_PAGES: SubjectPage[] = [
  {
    slug: "maths",
    metaTitle: "Maths Tutor Melbourne | Ivanhoe, Heidelberg, Northcote & Inner North",
    metaDescription:
      "Maths tutor in Ivanhoe, Heidelberg, Northcote, Bundoora, Viewbank, Fairfield, Preston, Rosanna, Hawthorn, and surrounding suburbs. VCE Methods, Specialist, and General Maths. In-person and online.",
  },
  {
    slug: "english",
    metaTitle: "English Tutor Melbourne | Ivanhoe, Heidelberg, Northcote & Inner North",
    metaDescription:
      "English tutor in Ivanhoe, Heidelberg, Northcote, Bundoora, Viewbank, Fairfield, Preston, Rosanna, Hawthorn, and surrounding suburbs. VCE English, Literature, and English Language. In-person and online.",
  },
];
