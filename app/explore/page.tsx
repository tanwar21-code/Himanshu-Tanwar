import type { Metadata } from "next";
import { ExploreProfileClient } from "@/components/ExploreProfileClient";

export const metadata: Metadata = {
  title: "Explore & GitHub Profile",
  description:
    "Live GitHub engineering telemetry, 52-week contribution graph, and full project catalog for Himanshu Tanwar (@tanwar21-code).",
  openGraph: {
    title: "Explore & GitHub Profile | Himanshu Tanwar",
    description:
      "Live GitHub engineering telemetry and complete AI & Full-Stack project index.",
    type: "profile",
  },
};

export default function ExplorePage() {
  return <ExploreProfileClient />;
}
