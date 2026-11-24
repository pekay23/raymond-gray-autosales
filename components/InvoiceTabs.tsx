"use client";

import React from "react";
import { cn } from "@/components/ui/utils";

export type Tab = "drafts" | "issued" | "receipts";

interface InvoiceTabsProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
  counts: { drafts: number; issued: number; receipts: number };
}

const tabConfig: { id: Tab; label: string; countKey: keyof InvoiceTabsProps["counts"] }[] = [
  { id: "drafts", label: "Drafts", countKey: "drafts" },
  { id: "issued", label: "Issued", countKey: "issued" },
  { id: "receipts", label: "Receipts", countKey: "receipts" },
];

export function InvoiceTabs({ activeTab, onTabChange, counts }: InvoiceTabsProps) {
  const tabRefs = React.useRef<(HTMLButtonElement | null)[]>([]);

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    let newIndex = index;
    switch (e.key) {
      case "ArrowRight":
      case "ArrowDown":
        e.preventDefault();
        newIndex = (index + 1) % tabConfig.length;
        break;
      case "ArrowLeft":
      case "ArrowUp":
        e.preventDefault();
        newIndex = (index - 1 + tabConfig.length) % tabConfig.length;
        break;
      case "Home":
        e.preventDefault();
        newIndex = 0;
        break;
      case "End":
        e.preventDefault();
        newIndex = tabConfig.length - 1;
        break;
      default:
        return;
    }
    tabRefs.current[newIndex]?.focus();
    onTabChange(tabConfig[newIndex].id);
  };

  return (
    <div
      className="invoice-tabs"
      role="tablist"
      aria-label="Document type"
    >
      {tabConfig.map((tab, index) => (
        <button
          key={tab.id}
          ref={(el) => { tabRefs.current[index] = el; }}
          role="tab"
          id={`tab-${tab.id}`}
          aria-selected={activeTab === tab.id}
          aria-controls={`tabpanel-${tab.id}`}
          tabIndex={activeTab === tab.id ? 0 : -1}
          className={cn(
            "invoice-tabs-button",
            activeTab === tab.id && "active"
          )}
          onClick={() => onTabChange(tab.id)}
          onKeyDown={(e) => handleKeyDown(e, index)}
        >
          {tab.label}
          <span className="count" aria-label={`${counts[tab.countKey]} ${tab.label.toLowerCase()}`}>
            {counts[tab.countKey]}
          </span>
        </button>
      ))}
    </div>
  );
}