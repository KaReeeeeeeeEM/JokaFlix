import { JsonLd } from "../../components/seo/JsonLd";
import { breadcrumbJsonLd, createMetadata } from "../../lib/seo";
import TimeBasedPage from "../../screens/TimeBased";

export const metadata = createMetadata({
  title: "Time-Based Movie Releases",
  description: "Explore movie releases month by month. Choose a year and find the titles you want to watch on your timeline.",
  path: "/time-based",
  keywords: ["movie releases by year", "movie release calendar", "movies by month"],
});

export default function Page() {
  return <><JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Time-Based", path: "/time-based" }])} /><TimeBasedPage /></>;
}
