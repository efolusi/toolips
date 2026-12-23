// Questions and answers in Meridian's Accordion: a row opens with a click, Enter or Space, the arrow keys move
// between rows, and each opens in 180 ms (none under reduced motion). Every answer is in the HTML; without a script
// the stylesheet shows them all (src/app/site.css).

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@efolusi/meridian/display/Accordion.js";

import { Text } from "~/components/Text";
import type { Locale } from "~/lib/i18n";

export function Faq({ lang, items }: { lang: Locale; items: readonly { q: string; a: string }[] }) {
  return (
    <Accordion type="multiple" className="faq">
      {items.map((item, i) => (
        <AccordionItem key={item.q} value={`q${i}`}>
          <AccordionTrigger>
            <Text lang={lang} text={item.q} />
          </AccordionTrigger>
          <AccordionContent forceMount>
            <p>
              <Text lang={lang} text={item.a} />
            </p>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
