import { Layout } from "@/components/layout/Layout";

interface Section {
  heading: string;
  body: string[];
}

function LegalPage({ title, updated, sections }: { title: string; updated: string; sections: Section[] }) {
  return (
    <Layout>
      <section className="pt-24 pb-16">
        <div className="container mx-auto px-4 max-w-3xl">
          <h1 className="font-display text-3xl md:text-4xl font-bold mb-2">{title}</h1>
          <p className="text-sm text-muted-foreground mb-10">Last updated {updated}</p>
          <div className="space-y-8">
            {sections.map((s) => (
              <section key={s.heading}>
                <h2 className="font-display text-xl font-bold mb-3">{s.heading}</h2>
                {s.body.map((p) => (
                  <p key={p} className="text-muted-foreground leading-relaxed mb-3">
                    {p}
                  </p>
                ))}
              </section>
            ))}
          </div>
        </div>
      </section>
    </Layout>
  );
}

const UPDATED = "27 November 2026";

export const Privacy = () => (
  <LegalPage
    title="Privacy Policy"
    updated={UPDATED}
    sections={[
      {
        heading: "What we collect",
        body: [
          "If you create an account we store your email address, your name, and the KCET details you choose to enter (rank, category and preferred branches), plus the colleges you save to your shortlist.",
          "You can use the college predictor without an account. Predictor searches made without an account are not stored.",
        ],
      },
      {
        heading: "How we use it",
        body: [
          "Your details are used only to prefill the predictor, keep your shortlist and give the AI counsellor context for your questions. We don't sell or share your data with advertisers.",
          "When you use the AI counsellor, your question, your rank and category, and your matching options are sent to Google's Gemini API to generate the answer.",
        ],
      },
      {
        heading: "Where it is stored",
        body: [
          "Data is stored in Supabase (PostgreSQL). Access rules in the database let each student read and change only their own profile and shortlist.",
        ],
      },
      {
        heading: "Your choices",
        body: [
          "You can edit your details on the dashboard at any time. To delete your account and all of its data, contact the site owner through the GitHub repository linked on the About page.",
        ],
      },
    ]}
  />
);

export const Terms = () => (
  <LegalPage
    title="Terms of Service"
    updated={UPDATED}
    sections={[
      {
        heading: "Guidance, not a guarantee",
        body: [
          "CET Navigator estimates your chances from closing ranks published by the Karnataka Examinations Authority (KEA) in past counselling rounds. Cutoffs change every year, so predictions are not a guarantee of a seat.",
          "Always confirm dates, rules, fees and seat details on the official KEA website before option entry or payment.",
        ],
      },
      {
        heading: "Not affiliated with KEA",
        body: ["CET Navigator is an independent student project. It is not run by or affiliated with KEA or the Government of Karnataka."],
      },
      {
        heading: "AI counsellor",
        body: [
          "Answers from the AI counsellor are generated automatically and can be wrong or out of date. Don't rely on them for decisions without checking official sources.",
        ],
      },
      {
        heading: "Fair use",
        body: ["Don't misuse the service, attempt to access other users' data, or scrape it at high volume."],
      },
    ]}
  />
);
