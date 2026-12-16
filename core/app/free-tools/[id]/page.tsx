import { redirect } from "next/navigation";
import { getToolSlugById } from "@/lib/cached-catalog";

export const metadata = {
  robots: { index: false, follow: false }
};

export default async function Page({ params }: { params: { id: string } }) {
  const slug = await getToolSlugById(params.id);

  if (slug) {
    redirect(`/tools/${slug}`);
  }

  redirect("/free-tools");
}
