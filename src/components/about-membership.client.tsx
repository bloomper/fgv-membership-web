"use client";

import { IdCard } from "lucide-react";
import { AboutPage } from "@bloomper/fgv-web-ui/shell/about-page";

/** The About page with Medlemskap's icon, which a server component cannot pass on. */
export function AboutMembership({ feedbackEmail }: { feedbackEmail: string }) {
  return (
    <AboutPage
      feedbackEmail={feedbackEmail}
      icon={IdCard}
    />
  );
}
