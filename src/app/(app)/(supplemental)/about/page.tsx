import { connection } from "next/server";
import { AboutMembership } from "@/components/about-membership.client";

export default async function Page() {
  await connection();

  return <AboutMembership feedbackEmail={process.env.FEEDBACK_EMAIL ?? ""} />;
}
