import { ExternalLink } from "lucide-react";

import Card from "@/components/ui/Card";
import type { CompanyProfile } from "@/lib/finnhub";
import { getCompanyDescription, type CompanyDescription } from "@/lib/wikipedia";

const LINK_CLASS = "text-accent hover:underline";

type AboutCompanyProps = {
  symbol: string;
  profile: CompanyProfile;
};

// Separate from the page so it can stream in: Wikipedia can be slow.
export default async function AboutCompany({symbol, profile}: AboutCompanyProps) {
  const description = await getCompanyDescription(symbol, profile.name).catch(() => null);
  return <AboutCompanyCard profile={profile} description={description} />;
}

type AboutCompanyCardProps = {
  profile: CompanyProfile;
  description: CompanyDescription | null;
};

export function AboutCompanyCard({profile, description}: AboutCompanyCardProps) {
  const { industry, listedOn, websiteUrl } = profile;
  const employees = description?.employees;

  const hostname = websiteUrl ? new URL(websiteUrl).hostname.replace(/^www\./, "") : "";

  const facts: [string, React.ReactNode][] = [];
  if (industry) facts.push(["Industry", industry]);
  if (employees) {
    facts.push([
      "Employees",
      <>
        {employees.count.toLocaleString("en-US")}{" "}
        <span className="text-xs font-normal text-secondary">({employees.year})</span>
      </>,
    ]);
  }
  if (listedOn) {
    facts.push([
      "Listed since",
      new Date(`${listedOn}T00:00:00Z`).toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }),
    ]);
  }
  if (websiteUrl) {
    facts.push([
      "Website",
      <a
        key="website"
        href={websiteUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex max-w-full items-center gap-1 ${LINK_CLASS}`}
      >
        <span className="min-w-0 break-words">{hostname}</span>
        <ExternalLink size={13} aria-hidden="true" className="shrink-0" />
      </a>,
    ]);
  }

  if (!description && facts.length === 0) return null;

  return (
    <Card className="p-6">
      <h2 className="font-serif text-xl font-semibold text-primary">
        about {profile.name.replace(/,?\s+(inc|corp|corporation|ltd|plc)\.?$/i, "")}
      </h2>

      {description && (
        <>
          <p className="mt-4 text-sm leading-relaxed text-primary">{description.text}</p>
          <p className="mt-2 text-xs text-secondary">
            From{" "}
            <a href={description.url} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
              Wikipedia
            </a>
            ,{" "}
            <a
              href="https://creativecommons.org/licenses/by-sa/4.0/"
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_CLASS}
            >
              CC BY-SA
            </a>
          </p>
        </>
      )}

      {facts.length > 0 && (
        <dl
          className={`mt-4 grid grid-cols-2 gap-x-5 gap-y-4 text-sm ${
            description ? "border-t border-card-border pt-4" : ""
          }`}
        >
          {facts.map(([label, value]) => (
            <div
              key={label}
              // Long addresses don't fit in half the card on a phone.
              className={label === "Website" && hostname.length > 15 ? "col-span-2" : "min-w-0"}
            >
              <dt className="text-xs text-secondary">{label}</dt>
              <dd className="mt-0.5 break-words font-medium text-primary">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </Card>
  );
}
