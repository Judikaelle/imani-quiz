import type { MetadataRoute } from "next";
import { reglesDesRobots } from "@/lib/seo/robots";

export default function robots(): MetadataRoute.Robots {
  return reglesDesRobots();
}
