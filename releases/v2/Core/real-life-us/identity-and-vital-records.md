---
id: "identity-and-vital-records"
title: "Creating & Locking Down Your Legal and Digital Identity"
type: "note"
status: "staged"
created: "2026-12-28"
updated: "2026-12-28"
source: "identity-and-vital-records.flow.json"
tags: ["playbook", "real-life-us"]
confidence: "medium"
reviewed_by: ""
---

# Creating & Locking Down Your Legal and Digital Identity

> Complete US identity stack playbook: core vital records (birth certificate, SSN, REAL ID, Passport + Card), credit & ChexSystems freezes, IRS IP PIN, digital MFA/passkeys, USPS Informed Delivery, and identity-theft recovery.

- **Flow ID:** `identity-and-vital-records`
- **Total Steps/Nodes:** 23
- **Verified Primary Links:** 15
- **Flow Builder JSON:** `identity-and-vital-records.flow.json` (`flow/2`)

## Flowchart

```mermaid
flowchart TD
  s1(["s1: Identity hardening audit initiated (turning 18, major move, document loss, or post-breach lockd"])
  s2[["s2: Verify or acquire all four foundational US identity documents in parallel"]]
  s3["s3: Order 2 certified raised-seal copies of your Birth Certificate from your birth state's Vital Re"]
  s4["s4: Verify you hold an original unlaminated Social Security card (or request a free replacement via"]
  s5["s5: Upgrade state driver's license or state ID to REAL ID compliance (gold star) at DMV using ident"]
  s6["s6: Apply for or renew a US Passport Book AND Passport Card (serves as a wallet-sized federal REAL "]
  s7["s7: Store original vital records in a fireproof/waterproof home safe or bank safe-deposit box, and "]
  s8[["s8: Freeze all three credit bureaus, ChexSystems banking bureau, and enroll in IRS Identity Protect"]]
  s9["s9: Place a free Security Freeze at Equifax, Experian, and TransUnion to block unauthorized credit "]
  s10["s10: Place a free ChexSystems Security Freeze to prevent fraudulent checking/savings account opening"]
  s11["s11: Enroll in the IRS Identity Protection PIN (IP PIN) program so no federal tax return can be e-fi"]
  s12[["s12: Harden core digital identity accounts, recovery codes, and physical mail monitoring in parallel"]]
  s13["s13: Migrate all logins into a zero-knowledge password manager with unique 20+ char passwords, enabl"]
  s14["s14: Print master password emergency sheet and 2FA recovery codes onto paper, seal in a tamper-evide"]
  s15["s15: Enroll your residential address in USPS Informed Delivery to receive daily morning scans of inc"]
  s16{"s16: Are all 4 vital documents secured, all 4 bureau freezes + IP PIN active, and zero unauthorized "}
  s17["s17: Set an annual calendar reminder to pull free credit reports, rotate IRS IP PIN retrieval, and c"]
  s18["s18: Submit replacement vital-record applications or complete any unconfirmed bureau freeze PIN/acco"]
  s19[/"s19: Go back to core vital records and lockdown audit (up to 3 rounds until all controls confirm act"/]
  s20["s20: File an official FTC Identity Theft Report at IdentityTheft.gov to generate a personalized reco"]
  s21["s21: Dispute fraudulent accounts in writing with each bureau and creditor enclosing the FTC Affidavi"]
  s22[/"s22: Go back to verification gate after disputes clear (up to 3 rounds before escalating to CFPB/Sta"/]
  s23(["s23: Legal vital records, credit/banking freezes, IRS IP PIN, and digital identity fully locked down"])
  s1 --> s2
  s2 -->|"Certified Birth Certificate"| s3
  s3 --> s7
  s2 -->|"Social Security Card"| s4
  s4 --> s7
  s2 -->|"REAL ID / State DL"| s5
  s5 --> s7
  s2 -->|"US Passport + Card"| s6
  s6 --> s7
  s7 --> s8
  s8 -->|"Equifax / Experian / TransUnion"| s9
  s9 --> s12
  s8 -->|"ChexSystems Freeze"| s10
  s10 --> s12
  s8 -->|"IRS IP PIN"| s11
  s11 --> s12
  s12 -->|"Password Manager & Passkeys"| s13
  s13 --> s16
  s12 -->|"Offline Recovery Kit"| s14
  s14 --> s16
  s12 -->|"USPS Informed Delivery"| s15
  s15 --> s16
  s16 -->|"Locked down & clean"| s17
  s17 --> s23
  s16 -->|"Missing document or freeze gap"| s18
  s18 --> s19
  s16 -->|"Suspected identity theft or lost ID"| s20
  s20 --> s21
  s21 --> s22
  s19 -.->|loop| s2
  s22 -.->|loop| s16
```

## Granular Step-by-Step Playbook

| Step | Phase | Type | Action & Details | Decision / Failure Path | Primary Sources |
|---|---|---|---|---|---|
| `s1` | Audit | trigger | Identity hardening audit initiated (turning 18, major move, document loss, or post-breach lockdown) | — | [USA.gov Request Documents](https://www.usa.gov/request-documents) |
| `s2` | Core Vital Records | parallel | Verify or acquire all four foundational US identity documents in parallel | — | — |
| `s3` | Core Vital Records | step | Order 2 certified raised-seal copies of your Birth Certificate from your birth state's Vital Records office (never rely on hospital keepsake certificates) | — | [USA.gov Birth Certificate](https://www.usa.gov/birth-certificate) |
| `s4` | Core Vital Records | step | Verify you hold an original unlaminated Social Security card (or request a free replacement via SSA.gov / local SSA office); store securely at home, never in your wallet | — | [SSA Replace Card](https://www.ssa.gov/number-card/replace-card) |
| `s5` | Core Vital Records | step | Upgrade state driver's license or state ID to REAL ID compliance (gold star) at DMV using identity proof, SSN proof, and two residency proofs | — | [DHS REAL ID](https://www.dhs.gov/real-id) |
| `s6` | Core Vital Records | step | Apply for or renew a US Passport Book AND Passport Card (serves as a wallet-sized federal REAL ID and citizenship proof without carrying your book) and calendar renewal 9 months before expiration | — | [Apply for US Passport](https://travel.state.gov/en/passports/apply/adults.html)<br>[Renew/Replace Passport](https://travel.state.gov/en/passports/renew-replace.html) |
| `s7` | Physical Storage | step | Store original vital records in a fireproof/waterproof home safe or bank safe-deposit box, and save encrypted high-DPI scans in an offline encrypted vault | — | — |
| `s8` | Financial & Tax Lockdown | parallel | Freeze all three credit bureaus, ChexSystems banking bureau, and enroll in IRS Identity Protection PIN in parallel | — | — |
| `s9` | Financial & Tax Lockdown | step | Place a free Security Freeze at Equifax, Experian, and TransUnion to block unauthorized credit pulls; temporarily thaw only when applying for credit | — | [USA.gov Credit Freeze](https://www.usa.gov/credit-freeze)<br>[Equifax Freeze](https://www.equifax.com/personal/credit-report-services/credit-freeze/)<br>[Experian Freeze](https://www.experian.com/freeze/center.html)<br>[TransUnion Freeze](https://www.transunion.com/credit-freeze) |
| `s10` | Financial & Tax Lockdown | step | Place a free ChexSystems Security Freeze to prevent fraudulent checking/savings account openings under your SSN | — | [ChexSystems Freeze Info](https://www.chexsystems.com/security-freeze/information) |
| `s11` | Financial & Tax Lockdown | step | Enroll in the IRS Identity Protection PIN (IP PIN) program so no federal tax return can be e-filed using your SSN without your annual 6-digit PIN | — | [Get an IRS IP PIN](https://www.irs.gov/identity-theft-fraud-scams/get-an-identity-protection-pin) |
| `s12` | Digital & Mail Hardening | parallel | Harden core digital identity accounts, recovery codes, and physical mail monitoring in parallel | — | — |
| `s13` | Digital & Mail Hardening | step | Migrate all logins into a zero-knowledge password manager with unique 20+ char passwords, enable hardware security keys / passkeys (FIDO2) on primary email, banking, and carrier accounts, and set a carrier port-out PIN | — | [CISA Turn On MFA](https://www.cisa.gov/secure-our-world/turn-mfa) |
| `s14` | Digital & Mail Hardening | step | Print master password emergency sheet and 2FA recovery codes onto paper, seal in a tamper-evident envelope inside your fireproof safe, and register a backup hardware key | — | — |
| `s15` | Digital & Mail Hardening | step | Enroll your residential address in USPS Informed Delivery to receive daily morning scans of incoming physical mail and spot missing tax/bank notices early | — | [USPS Informed Delivery](https://www.usps.com/manage/informed-delivery.htm) |
| `s16` | Verification & Incident Gate | decision | Are all 4 vital documents secured, all 4 bureau freezes + IP PIN active, and zero unauthorized accounts or lost documents detected? | — | — |
| `s17` | Maintenance | step | Set an annual calendar reminder to pull free credit reports, rotate IRS IP PIN retrieval, and check passport/DL expiration dates | — | — |
| `s18` | Remediation | step | Submit replacement vital-record applications or complete any unconfirmed bureau freeze PIN/account verifications | — | — |
| `s19` | Remediation | goto | Go back to core vital records and lockdown audit (up to 3 rounds until all controls confirm active) | Loops back to `s2` | — |
| `s20` | Identity-Theft Recovery | step | File an official FTC Identity Theft Report at IdentityTheft.gov to generate a personalized recovery affidavit, place a 1-year Fraud Alert (or 7-year Extended Alert), and file a local police report | — | [IdentityTheft.gov Steps](https://www.identitytheft.gov/Steps) |
| `s21` | Identity-Theft Recovery | step | Dispute fraudulent accounts in writing with each bureau and creditor enclosing the FTC Affidavit, report lost passport via Form DS-64, and rotate all compromised credentials | — | [Renew/Replace Passport](https://travel.state.gov/en/passports/renew-replace.html) |
| `s22` | Identity-Theft Recovery | goto | Go back to verification gate after disputes clear (up to 3 rounds before escalating to CFPB/State AG) | Loops back to `s16` | — |
| `s23` | Complete | end | Legal vital records, credit/banking freezes, IRS IP PIN, and digital identity fully locked down and recoverable | — | — |

---

## Related playbooks

- [[Core/real-life-us/american-bureaucracy-101|American Bureaucracy 101 (Universal Agency Playbook)]]
- [[Core/real-life-us/us-taxes-101|Doing US Taxes 101 (Individual & Single-Member LLC)]]

[[Home|Back to all playbooks]]

Flow Builder source: `_Attachments/flows/identity-and-vital-records.flow.json`
