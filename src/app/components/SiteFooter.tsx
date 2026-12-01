import Image from "next/image";
import Link from "next/link";

import {RichText} from "@/app/components/RichText";
import type {Locale} from "@/i18n/config";
import type {SiteChrome} from "@/app/components/siteChrome";

type SiteFooterProps = {
  footer: SiteChrome["footer"];
  locale: Locale;
};

const contactEmail = "jo@borntofeast.co";
const contactCopy = {
  en: {
    heading: "Get in touch",
    body: "I’m open to paid brand partnerships, sponsorships, and sponsored recipe development. Have a project in mind, a recipe question, or just fancy a chat? I’d love to hear from you.",
  },
  no: {
    heading: "Ta kontakt",
    body: "Jeg er åpen for betalte merkevaresamarbeid, sponsoravtaler og sponset oppskriftsutvikling. Har du et prosjekt i tankene, et spørsmål om en oppskrift eller bare lyst til å slå av en prat? Jeg hører gjerne fra deg.",
  },
};

export function SiteFooter({footer, locale}: SiteFooterProps) {
  const contact = contactCopy[locale];
  return (
    <footer className="border-t-4 border-[#240B36] bg-[#e55224] px-4 py-9 text-[#240B36] sm:px-8 sm:py-10">
      <div className="mx-auto grid max-w-7xl gap-8 md:grid-cols-[1fr_minmax(0,24rem)] md:items-start">
        <div>
          <Image
            src="/born-to-feast-logo.svg"
            alt="Born to Feast"
            width={150}
            height={58}
            className="h-auto w-32 sm:w-36"
          />
          <RichText
            value={footer.intro}
            className="mt-5 max-w-prose space-y-3 text-base leading-[1.55rem] sm:text-lg sm:leading-[1.65rem]"
          />
        </div>

        <div className="space-y-6">
          <section aria-labelledby="footer-contact-heading">
            <h2 id="footer-contact-heading" className="font-serif text-2xl font-black lowercase">
              {contact.heading}
            </h2>
            <p className="mt-2 text-base leading-[1.55rem]">{contact.body}</p>
            <a
              href={`mailto:${contactEmail}`}
              className="mt-3 inline-flex min-h-11 items-center font-bold underline underline-offset-4 sm:min-h-0"
            >
              {contactEmail}
            </a>
          </section>

          <nav
            aria-label="Footer navigation"
            className="grid gap-2 text-base font-medium lowercase sm:flex sm:flex-wrap sm:gap-4 sm:text-sm"
          >
            {footer.links.map((link) => (
              <Link
                key={`${link.label}-${link.href}`}
                href={link.href}
                target={link.openInNewTab ? "_blank" : undefined}
                rel={link.openInNewTab ? "noreferrer" : undefined}
                className="flex min-h-10 items-center sm:min-h-0"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
