type Props = {
  title: string;
  description: string;
};

export function PlaceholderPage({ title, description }: Props) {
  return (
    <section className="placeholderPage">
      <p className="eyebrow">CloudInsight AI</p>
      <h1>{title}</h1>
      <p>{description}</p>
      <div className="card">
        <h2>Module foundation ready</h2>
        <p>This module is now part of the enterprise navigation and will be implemented in the next product phase.</p>
      </div>
    </section>
  );
}
