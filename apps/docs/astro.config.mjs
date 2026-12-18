import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";

// The sidebar follows Diátaxis: four kinds of pages, each answering a different need.
export default defineConfig({
  integrations: [
    starlight({
      title: "ARWF Docs",
      sidebar: [
        { label: "Tutorials", items: [{ autogenerate: { directory: "tutorials" } }] },
        { label: "How-to guides", items: [{ autogenerate: { directory: "how-to" } }] },
        { label: "Reference", items: [{ autogenerate: { directory: "reference" } }] },
        { label: "Explanation", items: [{ autogenerate: { directory: "explanation" } }] },
        { label: "Decisions", items: [{ autogenerate: { directory: "decisions" } }] },
      ],
    }),
  ],
});
