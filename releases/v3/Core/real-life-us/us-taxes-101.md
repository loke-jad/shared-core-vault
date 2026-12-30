---
id: "us-taxes-101"
title: "Doing US Taxes 101 (Individual & Single-Member LLC)"
type: "note"
status: "staged"
created: "2026-12-28"
updated: "2026-12-28"
source: "us-taxes-101.flow.json"
tags: ["playbook", "real-life-us"]
confidence: "medium"
reviewed_by: ""
---

# Doing US Taxes 101 (Individual & Single-Member LLC)

> End-to-end US federal and California tax workflow: document gathering, Schedule C & quarterly 1040-ES, filing path selection, Form 4868 extension, payments/refunds, IRS notice/1040-X amendments, and retention.

- **Flow ID:** `us-taxes-101`
- **Total Steps/Nodes:** 26
- **Verified Primary Links:** 17
- **Flow Builder JSON:** `us-taxes-101.flow.json` (`flow/2`)

## Flowchart

```mermaid
flowchart TD
  s1(["s1: Tax year ends (Jan 1) or quarterly estimated tax deadline approaches (Apr 15, Jun 15, Sep 15, J"])
  s2[["s2: Collect all income statements, business ledgers, and deduction proofs in parallel"]]
  s3["s3: Download W-2s, 1099-NEC, 1099-K, 1099-INT/DIV/B, and Schedule K-1s; reconcile totals against ba"]
  s4["s4: Reconcile business gross receipts, categorized ordinary/necessary expenses, home-office square "]
  s5["s5: Pull prior-year AGI, 1098 mortgage/tuition statements, HSA/IRA contributions, charitable receip"]
  s6{"s6: Are all expected W-2, 1099, K-1, and expense records received and reconciled?"}
  s7["s7: Determine filing status, compare Standard Deduction vs Itemized Deductions (Schedule A), and co"]
  s8["s8: Contact issuer for missing W-2/1099 or estimate tax due and file Form 4868 by April 15 (note: e"]
  s9[/"s9: Go back to document gathering once missing forms arrive (up to 3 rounds before Oct 15 deadline)"/]
  s10{"s10: Which filing channel fits your income level and return complexity?"}
  s11["s11: Check AGI eligibility for IRS Free File guided software or use Free File Fillable Forms for sel"]
  s12["s12: Import 1099s and Schedule C categories into vetted tax software supporting both Federal Form 10"]
  s13["s13: Deliver reconciled P&L, balance sheet, 1099s, and prior returns to a licensed CPA or Enrolled A"]
  s14["s14: Verify SSNs/EIN, bank routing/account numbers, IRS IP PIN (if enrolled), Schedule C totals, and"]
  s15[["s15: Submit Federal and State returns and settle balances or set up quarterly estimated payments in "]]
  s16["s16: E-file Federal Form 1040, save the IRS acceptance confirmation PDF, and pay any balance via IRS"]
  s17["s17: E-file State return (e.g., CA Form 540 and LLC Form 568 if applicable), save acceptance confirm"]
  s18["s18: Calculate safe-harbor quarterly estimated tax vouchers (Form 1040-ES + state equivalents) if ex"]
  s19["s19: Confirm e-file acceptance (not just submission), track refund via IRS Where's My Refund, and ve"]
  s20{"s20: Did the e-file reject, an IRS/state notice arrive, or a late corrected 1099 reveal an error?"}
  s21["s21: Archive signed Federal + State PDFs, e-file receipts, and all supporting receipts in encrypted "]
  s22["s22: Read the IRS rejection code (usually prior-year AGI mismatch or missing IP PIN), correct the fi"]
  s23[/"s23: Go back to pre-submit audit and re-file (up to 3 rounds before mailing paper return via Certifi"/]
  s24["s24: Read the IRS notice letter code and response deadline, gather documentation, and file Form 1040"]
  s25[/"s25: Go back to tracking until IRS confirms notice resolution or Form 1040-X processing (up to 3 rou"/]
  s26(["s26: US Federal and State taxes filed, settled, archived for 3–7 years, and quarterly estimated date"])
  s1 --> s2
  s2 -->|"Wage & 1099 Forms"| s3
  s3 --> s6
  s2 -->|"LLC / Schedule C Ledger"| s4
  s4 --> s6
  s2 -->|"Deductions & Prior Return"| s5
  s5 --> s6
  s6 -->|"Complete"| s7
  s7 --> s10
  s6 -->|"Missing forms (chase or extend)"| s8
  s8 --> s9
  s10 -->|"IRS Free File / Fillable Forms"| s11
  s11 --> s14
  s10 -->|"Commercial Tax Software"| s12
  s12 --> s14
  s10 -->|"CPA / Enrolled Agent"| s13
  s13 --> s14
  s14 --> s15
  s15 -->|"Federal E-File & Pay"| s16
  s16 --> s19
  s15 -->|"State E-File & Pay (CA FTB)"| s17
  s17 --> s19
  s15 -->|"Next-Year Quarterly 1040-ES"| s18
  s18 --> s19
  s19 --> s20
  s20 -->|"Accepted & clean"| s21
  s21 --> s26
  s20 -->|"E-file rejected"| s22
  s22 --> s23
  s20 -->|"Notice or error after acceptance"| s24
  s24 --> s25
  s9 -.->|loop| s2
  s23 -.->|loop| s14
  s25 -.->|loop| s19
```

## Granular Step-by-Step Playbook

| Step | Phase | Type | Action & Details | Decision / Failure Path | Primary Sources |
|---|---|---|---|---|---|
| `s1` | Preparation | trigger | Tax year ends (Jan 1) or quarterly estimated tax deadline approaches (Apr 15, Jun 15, Sep 15, Jan 15) | — | [IRS How to File](https://www.irs.gov/filing/individuals/how-to-file) |
| `s2` | Document Gathering | parallel | Collect all income statements, business ledgers, and deduction proofs in parallel | — | — |
| `s3` | Document Gathering | step | Download W-2s, 1099-NEC, 1099-K, 1099-INT/DIV/B, and Schedule K-1s; reconcile totals against bank deposits and IRS Wage & Income Transcript | — | [IRS Publication 17](https://www.irs.gov/publications/p17) |
| `s4` | Document Gathering | step | Reconcile business gross receipts, categorized ordinary/necessary expenses, home-office square footage, and mileage log for Schedule C (Form 1040) | — | [About Schedule C](https://www.irs.gov/forms-pubs/about-schedule-c-form-1040) |
| `s5` | Document Gathering | step | Pull prior-year AGI, 1098 mortgage/tuition statements, HSA/IRA contributions, charitable receipts, and quarterly estimated payments already made | — | [IRS Recordkeeping (TC 305)](https://www.irs.gov/taxtopics/tc305) |
| `s6` | Document Gathering | decision | Are all expected W-2, 1099, K-1, and expense records received and reconciled? | — | — |
| `s7` | Document Gathering | step | Determine filing status, compare Standard Deduction vs Itemized Deductions (Schedule A), and compute self-employment tax (Schedule SE) plus QBI deduction | — | [IRS Publication 17](https://www.irs.gov/publications/p17) |
| `s8` | Document Gathering | step | Contact issuer for missing W-2/1099 or estimate tax due and file Form 4868 by April 15 (note: extension to FILE until Oct 15, NOT an extension to PAY) | — | [About Form 4868](https://www.irs.gov/forms-pubs/about-form-4868)<br>[CA FTB Extension to File](https://www.ftb.ca.gov/file/when-to-file/extension-to-file.html) |
| `s9` | Document Gathering | goto | Go back to document gathering once missing forms arrive (up to 3 rounds before Oct 15 deadline) | Loops back to `s2` | — |
| `s10` | Filing Path | decision | Which filing channel fits your income level and return complexity? | — | — |
| `s11` | Filing Path | step | Check AGI eligibility for IRS Free File guided software or use Free File Fillable Forms for self-prepared federal returns | — | [IRS Free File](https://www.irs.gov/Freefile)<br>[Free File Available Forms](https://www.irs.gov/filing/free-file-most-commonly-filed-federal-forms-are-available) |
| `s12` | Filing Path | step | Import 1099s and Schedule C categories into vetted tax software supporting both Federal Form 1040 and State returns (e.g., CA Form 540 + LLC Form 568) | — | [CA FTB Personal Filing](https://www.ftb.ca.gov/file/personal/index.html)<br>[CA FTB Form 568 Booklet](https://www.ftb.ca.gov/forms/2025/2025-568-booklet.html) |
| `s13` | Filing Path | step | Deliver reconciled P&L, balance sheet, 1099s, and prior returns to a licensed CPA or Enrolled Agent via encrypted portal and review draft return before signing Form 8879 | — | — |
| `s14` | Pre-Submit Audit | step | Verify SSNs/EIN, bank routing/account numbers, IRS IP PIN (if enrolled), Schedule C totals, and state LLC annual $800 franchise tax (CA Form 3522/568) before e-filing | — | [CA FTB Business Due Dates](https://www.ftb.ca.gov/file/when-to-file/due-dates-business.html) |
| `s15` | Submit & Settle | parallel | Submit Federal and State returns and settle balances or set up quarterly estimated payments in parallel | — | — |
| `s16` | Submit & Settle | step | E-file Federal Form 1040, save the IRS acceptance confirmation PDF, and pay any balance via IRS Direct Pay or EFTPS by the filing deadline | — | [IRS Payments](https://www.irs.gov/payments) |
| `s17` | Submit & Settle | step | E-file State return (e.g., CA Form 540 and LLC Form 568 if applicable), save acceptance confirmation, and pay via state Web Pay | — | [CA FTB Personal Filing](https://www.ftb.ca.gov/file/personal/index.html) |
| `s18` | Submit & Settle | step | Calculate safe-harbor quarterly estimated tax vouchers (Form 1040-ES + state equivalents) if expected tax owed exceeds $1,000, and calendar Apr/Jun/Sep/Jan dates | — | [IRS Estimated Taxes](https://www.irs.gov/businesses/small-businesses-self-employed/estimated-taxes) |
| `s19` | Tracking | step | Confirm e-file acceptance (not just submission), track refund via IRS Where's My Refund, and verify bank debit/credit cleared | — | [Where's My Refund](https://www.irs.gov/refunds/about-wheres-my-refund) |
| `s20` | Notice & Amendment Loop | decision | Did the e-file reject, an IRS/state notice arrive, or a late corrected 1099 reveal an error? | — | — |
| `s21` | Retention | step | Archive signed Federal + State PDFs, e-file receipts, and all supporting receipts in encrypted cloud + offline backup for 3 to 7 years (7 years for bad debt/worthless securities) | — | [IRS Recordkeeping Guide](https://www.irs.gov/newsroom/good-recordkeeping-year-round-helps-taxpayers-avoid-tax-time-frustration) |
| `s22` | Notice & Amendment Loop | step | Read the IRS rejection code (usually prior-year AGI mismatch or missing IP PIN), correct the field, and re-transmit e-file within the 5-day perfection window | — | — |
| `s23` | Notice & Amendment Loop | goto | Go back to pre-submit audit and re-file (up to 3 rounds before mailing paper return via Certified Mail) | Loops back to `s14` | — |
| `s24` | Notice & Amendment Loop | step | Read the IRS notice letter code and response deadline, gather documentation, and file Form 1040-X (Amended Return) plus corresponding state amendment if numbers changed | — | [Understanding Your IRS Notice](https://www.irs.gov/individuals/understanding-your-irs-notice-or-letter)<br>[Amended Returns (Form 1040-X)](https://www.irs.gov/faqs/irs-procedures/amended-returns-form-1040x) |
| `s25` | Notice & Amendment Loop | goto | Go back to tracking until IRS confirms notice resolution or Form 1040-X processing (up to 3 rounds before Taxpayer Advocate escalation) | Loops back to `s19` | — |
| `s26` | Complete | end | US Federal and State taxes filed, settled, archived for 3–7 years, and quarterly estimated dates calendared | — | — |

---

## Related playbooks

- [[Core/real-life-us/starting-a-business-us|Starting a US Business (LLC Formation to Compliance)]]
- [[Core/real-life-us/american-bureaucracy-101|American Bureaucracy 101 (Universal Agency Playbook)]]

[[Home|Back to all playbooks]]

Flow Builder source: `_Attachments/flows/us-taxes-101.flow.json`
