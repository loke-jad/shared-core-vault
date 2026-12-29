---
id: "starting-a-business-us"
title: "Starting a US Business (LLC Formation to Compliance)"
type: "note"
status: "staged"
created: "2026-12-28"
updated: "2026-12-28"
source: "starting-a-business-us.flow.json"
tags: ["playbook", "real-life-us"]
confidence: "medium"
reviewed_by: ""
---

# Starting a US Business (LLC Formation to Compliance)

> Step-by-step US LLC launch playbook: entity choice, name & USPTO trademark screening, Registered Agent, Articles of Organization, Operating Agreement, free IRS EIN, banking separation, licenses, and annual compliance.

- **Flow ID:** `starting-a-business-us`
- **Total Steps/Nodes:** 25
- **Verified Primary Links:** 14
- **Flow Builder JSON:** `starting-a-business-us.flow.json` (`flow/2`)

## Flowchart

```mermaid
flowchart TD
  s1(["s1: Decision made to launch a commercial venture in the United States requiring personal liability "])
  s2["s2: Select legal structure (Single-Member LLC, Multi-Member LLC, S-Corp election, or C-Corp) and fo"]
  s3[["s3: Screen business name availability across state entity registries, federal trademarks, and domai"]]
  s4["s4: Search the target Secretary of State business entity database (e.g., CA bizfile Online) to veri"]
  s5["s5: Run a federal trademark search on the USPTO Trademark Search database for phonetic, visual, and"]
  s6["s6: Verify availability of matching primary domain name and core platform handles without purchasin"]
  s7{"s7: Is the candidate business name clear in the State Registry and free of conflicting USPTO tradem"}
  s8["s8: Lock the chosen legal name (and register matching domain) for formation filings"]
  s9["s9: Brainstorm 3 alternative distinctive names avoiding descriptive or conflicting marks"]
  s10[/"s10: Go back to name and trademark screening (up to 3 rounds before consulting a trademark attorney)"/]
  s11["s11: Designate a Registered Agent with a physical street address in the formation state (either your"]
  s12["s12: File Articles of Organization (e.g., Form LLC-1 via CA Secretary of State bizfile Online) and p"]
  s13["s13: Draft and sign an Operating Agreement specifying member ownership percentages, capital contribu"]
  s14["s14: Apply directly on IRS.gov for a free Employer Identification Number (EIN) online during IRS ope"]
  s15["s15: Open a dedicated business checking account (and business credit card if needed) using your stam"]
  s16["s16: Set up double-entry bookkeeping software connected to the business bank feed, establish a recei"]
  s17[["s17: Complete state initial report, local business licenses, and sales-tax permits in parallel"]]
  s18["s18: File the initial Statement of Information / Initial Report (e.g., CA Form LLC-12 within 90 days"]
  s19["s19: Register for city/county business tax certificate or home-occupation permit, and file a Fictiti"]
  s20["s20: Register for a state Seller's Permit (e.g., via CA CDTFA) if selling tangible goods or taxable "]
  s21{"s21: Are Articles, Operating Agreement, EIN, business bank account, initial Statement of Information"}
  s22["s22: Calendar recurring compliance deadlines: biennial/annual Statement of Information, state franch"]
  s23["s23: Follow up on pending state filing rejections, bank KYC document requests, or local permit defic"]
  s24[/"s24: Go back to licenses and local filings verification (up to 3 rounds before consulting a business"/]
  s25(["s25: US LLC legally formed, banked separately, licensed, and locked into an annual compliance calend"])
  s1 --> s2
  s2 --> s3
  s3 -->|"State Entity Registry"| s4
  s4 --> s7
  s3 -->|"USPTO Trademark Search"| s5
  s5 --> s7
  s3 -->|"Domain & Social Handles"| s6
  s6 --> s7
  s7 -->|"Clear (proceed)"| s8
  s8 --> s11
  s7 -->|"Conflict found (rename)"| s9
  s9 --> s10
  s11 --> s12
  s12 --> s13
  s13 --> s14
  s14 --> s15
  s15 --> s16
  s16 --> s17
  s17 -->|"Statement of Information"| s18
  s18 --> s21
  s17 -->|"Local License & DBA"| s19
  s19 --> s21
  s17 -->|"Seller's Permit (Sales Tax)"| s20
  s20 --> s21
  s21 -->|"Ready to operate"| s22
  s22 --> s25
  s21 -->|"Item pending (resolve)"| s23
  s23 --> s24
  s10 -.->|loop| s3
  s24 -.->|loop| s17
```

## Granular Step-by-Step Playbook

| Step | Phase | Type | Action & Details | Decision / Failure Path | Primary Sources |
|---|---|---|---|---|---|
| `s1` | Planning | trigger | Decision made to launch a commercial venture in the United States requiring personal liability protection | — | [SBA 10 Steps to Start](https://www.sba.gov/business-guide/10-steps-start-your-business) |
| `s2` | Planning | step | Select legal structure (Single-Member LLC, Multi-Member LLC, S-Corp election, or C-Corp) and formation state (typically home state where you physically operate to avoid double foreign-qualification fees) | — | [SBA Register Your Business](https://www.sba.gov/business-guide/launch-your-business/register-your-business) |
| `s3` | Name & Trademark Screening | parallel | Screen business name availability across state entity registries, federal trademarks, and domains in parallel | — | — |
| `s4` | Name & Trademark Screening | step | Search the target Secretary of State business entity database (e.g., CA bizfile Online) to verify the exact LLC name is distinguishable and includes required designator ('LLC') | — | [SBA Choose Business Name](https://www.sba.gov/business-guide/launch-your-business/choose-your-business-name) |
| `s5` | Name & Trademark Screening | step | Run a federal trademark search on the USPTO Trademark Search database for phonetic, visual, and class-overlap conflicts before printing or branding | — | [USPTO Trademark Searching](https://www.uspto.gov/trademarks/search/federal-trademark-searching) |
| `s6` | Name & Trademark Screening | step | Verify availability of matching primary domain name and core platform handles without purchasing until legal screening clears | — | — |
| `s7` | Name & Trademark Screening | decision | Is the candidate business name clear in the State Registry and free of conflicting USPTO trademarks? | — | — |
| `s8` | Name & Trademark Screening | step | Lock the chosen legal name (and register matching domain) for formation filings | — | — |
| `s9` | Name & Trademark Screening | step | Brainstorm 3 alternative distinctive names avoiding descriptive or conflicting marks | — | — |
| `s10` | Name & Trademark Screening | goto | Go back to name and trademark screening (up to 3 rounds before consulting a trademark attorney) | Loops back to `s3` | — |
| `s11` | State Formation | step | Designate a Registered Agent with a physical street address in the formation state (either yourself or a commercial registered agent to keep your home address off public records) | — | [SBA Register Your Business](https://www.sba.gov/business-guide/launch-your-business/register-your-business) |
| `s12` | State Formation | step | File Articles of Organization (e.g., Form LLC-1 via CA Secretary of State bizfile Online) and pay the state filing fee; save the stamped filed PDF | — | [CA SoS Domestic LLC Forms](https://www.sos.ca.gov/business-programs/business-entities/forms/limited-liability-companies-california-domestic) |
| `s13` | Internal Governance | step | Draft and sign an Operating Agreement specifying member ownership percentages, capital contributions, voting rights, manager authority, and dissolution rules (required even for Single-Member LLCs to preserve liability veil) | — | — |
| `s14` | Federal Tax ID | step | Apply directly on IRS.gov for a free Employer Identification Number (EIN) online during IRS operating hours and immediately download the CP 575 confirmation PDF (never pay third-party fee sites) | — | [Apply for EIN Online (IRS)](https://www.irs.gov/businesses/small-businesses-self-employed/apply-for-an-employer-identification-number-ein-online)<br>[IRS EIN Overview](https://www.irs.gov/businesses/employer-identification-number) |
| `s15` | Financial Separation | step | Open a dedicated business checking account (and business credit card if needed) using your stamped Articles, EIN letter, and Operating Agreement; never commingle personal and business funds | — | [SBA Open Business Bank Account](https://www.sba.gov/business-guide/launch-your-business/open-business-bank-account) |
| `s16` | Financial Separation | step | Set up double-entry bookkeeping software connected to the business bank feed, establish a receipt-capture folder, and open a dedicated tax-reserve sub-account (set aside 25–30% of net profit) | — | — |
| `s17` | Licenses & Local Filings | parallel | Complete state initial report, local business licenses, and sales-tax permits in parallel | — | — |
| `s18` | Licenses & Local Filings | step | File the initial Statement of Information / Initial Report (e.g., CA Form LLC-12 within 90 days of formation) with the Secretary of State | — | [CA SoS Statements of Info](https://www.sos.ca.gov/business-programs/business-entities/statements)<br>[CA LLC Statement of Info](https://www.sos.ca.gov/business-programs/business-entities/forms/limited-liability-companies-statement-information) |
| `s19` | Licenses & Local Filings | step | Register for city/county business tax certificate or home-occupation permit, and file a Fictitious Business Name (DBA) if operating under a brand name different from the LLC legal name | — | [SBA Licenses & Permits](https://www.sba.gov/business-guide/launch-your-business/apply-licenses-permits) |
| `s20` | Licenses & Local Filings | step | Register for a state Seller's Permit (e.g., via CA CDTFA) if selling tangible goods or taxable items, and obtain general liability or E&O business insurance | — | [CA CDTFA Seller's Permit](https://www.cdtfa.ca.gov/formspubs/pub107/applying-for-a-sellers-permit.htm) |
| `s21` | Launch Readiness | decision | Are Articles, Operating Agreement, EIN, business bank account, initial Statement of Information, and required permits all verified and archived? | — | — |
| `s22` | Annual Compliance Loop | step | Calendar recurring compliance deadlines: biennial/annual Statement of Information, state franchise tax (e.g., CA $800 LLC tax due 15th day of 4th month), quarterly 1040-ES taxes, and Registered Agent renewal | — | [SBA Stay Legally Compliant](https://www.sba.gov/business-guide/manage-your-business/stay-legally-compliant)<br>[CA FTB Business Due Dates](https://www.ftb.ca.gov/file/when-to-file/due-dates-business.html) |
| `s23` | Launch Readiness | step | Follow up on pending state filing rejections, bank KYC document requests, or local permit deficiencies before invoicing customers | — | — |
| `s24` | Launch Readiness | goto | Go back to licenses and local filings verification (up to 3 rounds before consulting a business attorney) | Loops back to `s17` | — |
| `s25` | Complete | end | US LLC legally formed, banked separately, licensed, and locked into an annual compliance calendar | — | — |

---

## Related playbooks

- [[Core/real-life-us/us-taxes-101|Doing US Taxes 101 (Individual & Single-Member LLC)]]
- [[Core/real-life-us/american-bureaucracy-101|American Bureaucracy 101 (Universal Agency Playbook)]]

[[Home|Back to all playbooks]]

Flow Builder source: `_Attachments/flows/starting-a-business-us.flow.json`
