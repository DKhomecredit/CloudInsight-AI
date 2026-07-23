import { useNavigate } from "react-router-dom";

type ModuleCard = {
  title: string;
  description: string;
  to: string;
  status?: string;
};

type Props = {
  title: string;
  description: string;
  cards: ModuleCard[];
};

export function ModuleLandingPage({ title, description, cards }: Props) {
  const navigate = useNavigate();

  return (
    <>
      <div className="pageHeader">
        <div>
          <p className="eyebrow">CloudInsight AI</p>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
      </div>

      <section className="moduleGrid">
        {cards.map((card) => (
          <article
            key={card.title}
            className="moduleCard"
            onClick={() => navigate(card.to)}
          >
            <div className="moduleCardHeader">
              <h2>{card.title}</h2>
              {card.status && <span className="categoryBadge">{card.status}</span>}
            </div>
            <p>{card.description}</p>
            <strong>Open module â†’</strong>
          </article>
        ))}
      </section>
    </>
  );
}
