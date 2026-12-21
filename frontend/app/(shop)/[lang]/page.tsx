import { getDictionary } from "@/lib/i18n/get-dictionary";

export default async function HomePage() {
  const { home, site } = await getDictionary();

  return (
    <section className="space-y-3">
      <h1 className="text-3xl font-bold tracking-tight">{home.title}</h1>
      <p className="text-muted-foreground">{site.description}</p>
    </section>
  );
}
