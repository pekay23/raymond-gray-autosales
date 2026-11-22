"use client";

type Tab = "drafts" | "issued" | "receipts";

interface InvoiceTabsProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
  counts: { drafts: number; issued: number; receipts: number };
}

export function InvoiceTabs({ activeTab, onTabChange, counts }: InvoiceTabsProps) {
  return (
    <div className="invoice-tabs" role="tablist" aria-label="Document type">
      <button
        role="tab"
        aria-selected={activeTab === "drafts"}
        className={activeTab === "drafts" ? "active" : ""}
        onClick={() => onTabChange("drafts")}
      >
        Drafts <span className="count">{counts.drafts}</span>
      </button>
      <button
        role="tab"
        aria-selected={activeTab === "issued"}
        className={activeTab === "issued" ? "active" : ""}
        onClick={() => onTabChange("issued")}
      >
        Issued <span className="count">{counts.issued}</span>
      </button>
      <button
        role="tab"
        aria-selected={activeTab === "receipts"}
        className={activeTab === "receipts" ? "active" : ""}
        onClick={() => onTabChange("receipts")}
      >
        Receipts <span className="count">{counts.receipts}</span>
      </button>
    </div>
  );
}