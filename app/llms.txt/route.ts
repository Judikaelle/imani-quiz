import { texteLlms } from "@/lib/seo/llms";

export const dynamic = "force-static";

export function GET() {
  return new Response(texteLlms(), { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
