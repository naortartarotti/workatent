import type { StaticImageData } from "next/image";
import independent from "./assets/independent.jpg";
import agencyTeam from "./assets/agency-team.jpg";
import interview from "./assets/interview.jpg";

/** One photo per audience (Unsplash), shared by the home cards and each audience page. */
export const AUDIENCE_PHOTOS: Record<"independent" | "agencies" | "hiring", { src: StaticImageData; position: string }> = {
  independent: { src: independent, position: "object-[50%_35%]" },
  agencies: { src: agencyTeam, position: "object-[50%_40%]" },
  hiring: { src: interview, position: "object-[35%_40%]" },
};
