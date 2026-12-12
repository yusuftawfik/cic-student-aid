import en from "@messages/en.json";

export default function Home() {
  return (
    <main className="mx-auto max-w-md p-6">
      <h1 className="font-serif text-display">{en.app.name}</h1>
      <p className="mt-2 text-body text-fg-secondary">{en.home.comingSoon}</p>
    </main>
  );
}
