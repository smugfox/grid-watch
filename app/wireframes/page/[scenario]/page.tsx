import { notFound } from "next/navigation";
import { Console } from "../../console";
import { loadView, SCENARIOS } from "../../scenarios";

/** Dev-only route, so it may block on params. */
export const instant = false;

export const generateStaticParams = () => SCENARIOS.map((s) => ({ scenario: s.id }));

export default async function WireframePage({ params }: PageProps<"/wireframes/page/[scenario]">) {
  if (process.env.NODE_ENV === "production") notFound();
  const { scenario: id } = await params;
  const scenario = SCENARIOS.find((s) => s.id === id);
  if (!scenario) notFound();
  return <Console {...await loadView(scenario)} />;
}
