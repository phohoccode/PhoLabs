import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from '@ui-sdk/react/accordion';
import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';

export interface UiAccordionEntry {
  value: string;
  trigger: ReactNode;
  content: ReactNode;
}

export interface UiAccordionProps {
  items: UiAccordionEntry[];
  defaultValue?: string[];
  multiple?: boolean;
  className?: string;
}

export function UiAccordion({
  items,
  defaultValue,
  multiple = false,
  className = '',
}: UiAccordionProps) {
  return (
    <Accordion
      multiple={multiple}
      collapsible
      defaultValue={defaultValue}
      className={`w-full rounded-[20px] overflow-hidden border border-[var(--ap-border)] bg-[var(--ap-card-strong)] divide-y divide-[var(--ap-border)] ${className}`}
    >
      {items.map((item) => (
        <AccordionItem key={item.value} value={item.value} className="w-full">
          <AccordionHeader className="flex w-full">
            <AccordionTrigger className="group flex w-full items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer hover:bg-[var(--ap-card)]/60 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0071E3]">
              <div className="min-w-0 flex-1">{item.trigger}</div>
              <ChevronDown className="w-4 h-4 shrink-0 text-[var(--ap-muted)] transition-transform duration-200 group-aria-expanded:rotate-180" />
            </AccordionTrigger>
          </AccordionHeader>
          <AccordionPanel className="px-5 pb-4 pt-1 border-t border-[var(--ap-border)]/60 bg-[var(--ap-card)]/35">
            {item.content}
          </AccordionPanel>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
