/* The rules behind the page that aren't one state's own exemption, and where each one is written: federal law, the IRS,
   court decisions, and one state's tax levy, transfer law and time to claim an exemption, each as an example of many.
   words are copied from the source, and checked is the day it was read. "…" marks words left out. Dated dollar figures
   aren't kept here (js/figures.js has them). */
var FED = {
  // The plan
  plan: { id: 'plan', cite: '29 U.S.C. § 1056(d)(1)', url: 'https://www.law.cornell.edu/uscode/text/29/1056',
    words: 'benefits provided under the plan may not be assigned or alienated', checked: '2026-12-22' },
  ownerOnly: { id: 'ownerOnly', cite: '29 C.F.R. § 2510.3-3(b) and (c)(1)', url: 'https://www.law.cornell.edu/cfr/text/29/2510.3-3',
    words: 'An individual and his or her spouse shall not be deemed to be employees with respect to a trade or business … which is wholly owned by the individual or by the individual and his or her spouse', checked: '2026-12-22' },
  qdro: { id: 'qdro', cite: '29 U.S.C. § 1056(d)(3)', url: 'https://www.law.cornell.edu/uscode/text/29/1056',
    words: 'paragraph (1) shall not apply if the order is determined to be a qualified domestic relations order', checked: '2026-12-22' },
  planLevy: { id: 'planLevy', cite: '26 C.F.R. § 1.401(a)-13(b)(2)', url: 'https://www.law.cornell.edu/cfr/text/26/1.401(a)-13',
    words: 'shall not preclude the following: … The enforcement of a Federal tax levy', checked: '2026-12-22' },

  // The crossing
  withheld: { id: 'withheld', cite: 'IRS Publication 590-A', url: 'https://www.irs.gov/publications/p590a',
    words: 'if an eligible rollover distribution is paid directly to you, the payer must withhold 20% of it', checked: '2026-12-22' },
  sixtyDays: { id: 'sixtyDays', cite: 'IRS Publication 590-A', url: 'https://www.irs.gov/publications/p590a',
    words: 'You must generally make the rollover contribution by the 60th day after the day you receive the distribution', checked: '2026-12-22' },
  directCheck: { id: 'directCheck', cite: 'IRS, Rollovers of retirement plan and IRA distributions', url: 'https://www.irs.gov/retirement-plans/plan-participant-employee/rollovers-of-retirement-plan-and-ira-distributions',
    words: 'The administrator may issue your distribution in the form of a check made payable to your new account. No taxes will be withheld from your transfer amount.', checked: '2026-12-23' },
  form8606: { id: 'form8606', cite: 'IRS Publication 590-A', url: 'https://www.irs.gov/publications/p590a',
    words: 'To designate contributions as nondeductible, you must file Form 8606.', checked: '2026-12-22' },
  backToPlan: { id: 'backToPlan', cite: '26 U.S.C. § 408(d)(3)(A)(ii)', url: 'https://www.law.cornell.edu/uscode/text/26/408',
    words: 'the maximum amount which may be paid into such plan may not exceed the portion of the amount received which is includible in gross income', checked: '2026-12-23' },
  pretaxFirst: { id: 'pretaxFirst', cite: '26 U.S.C. § 408(d)(3)(H)', url: 'https://www.law.cornell.edu/uscode/text/26/408',
    words: 'the portion of such distribution rolled over to an eligible retirement plan … shall be treated as from income on the contract', checked: '2026-12-23' },
  form5498: { id: 'form5498', cite: 'IRS instructions for Form 5498', url: 'https://www.irs.gov/instructions/i1099r',
    words: 'You must report the receipt of a direct rollover from a qualified plan … to an IRA. Report a direct rollover in box 2.', checked: '2026-12-23' },
  cashedOut: { id: 'cashedOut', cite: 'In re Gagow, Bankr. D. Nev. 2018', url: 'https://www.nvb.uscourts.gov/downloads/opinions/mkn-18-12728-lou-shamoon-gagow.pdf',
    words: 'does not apply to the Cash that the Debtor withdrew', checked: '2026-12-22' },

  // The account
  ownDeals: { id: 'ownDeals', cite: 'IRS, Retirement topics: Prohibited transactions', url: 'https://www.irs.gov/retirement-plans/plan-participant-employee/retirement-topics-prohibited-transactions',
    words: 'Borrowing money from it … Buying property for personal use (present or future) with IRA funds … the account stops being an IRA as of the first day of that year', checked: '2026-12-23' },
  sepLevy: { id: 'sepLevy', cite: 'Lampkins v. Golden, 6th Cir. 2002, unpublished', url: 'https://static.case.law/f-appx/28/html/0409-01.html',
    words: 'the Michigan statute upon which Defendant relies is preempted under federal law, such that the RHG SEP is subject to garnishment', checked: '2026-12-23' },

  // Whose law, and claiming it
  forum: { id: 'forum', cite: 'Bagby v. Davis, Cal. Ct. App. 2026', url: 'https://courts.ca.gov/opinions/archive/B333649.PDF',
    words: 'the law of the forum state governs the determination of whether an asset is exempt from collection', checked: '2026-12-22' },
  domicile: { id: 'domicile', cite: '11 U.S.C. § 522(b)(3)(A)', url: 'https://www.law.cornell.edu/uscode/text/11/522',
    words: 'the place in which the debtor’s domicile has been located for the 730 days immediately preceding the date of the filing of the petition', checked: '2026-12-23' },
  claimIt: { id: 'claimIt', cite: 'Cal. Code Civ. Proc. § 703.520(a)', url: 'https://california.public.law/codes/code_of_civil_procedure_section_703.520',
    words: 'If the claimant is personally served, the claim shall be made within 15 days after the date the notice of levy on the property claimed to be exempt is served', checked: '2026-12-23' },

  // A bankruptcy
  bankruptcy: { id: 'bankruptcy', cite: '11 U.S.C. § 522(b)(3)(C) and (d)(12)', url: 'https://www.law.cornell.edu/uscode/text/11/522',
    words: 'retirement funds … in a fund or account that is exempt from taxation', checked: '2026-12-22' },
  rollover: { id: 'rollover', cite: '11 U.S.C. § 522(b)(4)', url: 'https://www.law.cornell.edu/uscode/text/11/522',
    words: 'shall not cease to qualify for exemption', checked: '2026-12-22' },
  cap: { id: 'cap', cite: '11 U.S.C. § 522(n)', url: 'https://www.law.cornell.edu/uscode/text/11/522',
    words: 'without regard to amounts attributable to rollover contributions … and earnings thereon', checked: '2026-12-22' },
  stillOwed: { id: 'stillOwed', cite: '11 U.S.C. § 522(c)(1)', url: 'https://www.law.cornell.edu/uscode/text/11/522',
    words: 'such property shall be liable for a debt of a kind specified in such paragraph', checked: '2026-12-22' },

  // What gets through
  taxLevy: { id: 'taxLevy', cite: '26 U.S.C. § 6334(c)', url: 'https://www.law.cornell.edu/uscode/text/26/6334',
    words: 'no property or rights to property shall be exempt from levy other than the property specifically made exempt', checked: '2026-12-22' },
  stateLevy: { id: 'stateLevy', cite: 'Mass. G.L. c. 62C, § 55A(c)', url: 'https://malegislature.gov/Laws/GeneralLaws/PartI/TitleIX/Chapter62C/Section55A',
    words: 'Notwithstanding any other law, no property or rights to property shall be exempt from levy other than the property specifically made exempt', checked: '2026-12-22' },
  supportFunds: { id: 'supportFunds', cite: '42 U.S.C. § 666(c)(1)(G)', url: 'https://www.law.cornell.edu/uscode/text/42/666',
    words: 'attaching public and private retirement funds', checked: '2026-12-22' },
  fines: { id: 'fines', cite: '18 U.S.C. § 3613(a) and (f)', url: 'https://www.law.cornell.edu/uscode/text/18/3613',
    words: 'a judgment imposing a fine may be enforced against all property or rights to property of the person fined', checked: '2026-12-22' },
  clawback: { id: 'clawback', cite: '11 U.S.C. § 548(a)(1)(A)', url: 'https://www.law.cornell.edu/uscode/text/11/548',
    words: 'with actual intent to hinder, delay, or defraud any entity', checked: '2026-12-22' },
  stateFraud: { id: 'stateFraud', cite: '740 ILCS 160/5', url: 'https://www.ilga.gov/documents/legislation/ilcs/documents/074001600K5.htm',
    words: 'with actual intent to hinder, delay, or defraud', checked: '2026-12-22' },
  stateUndone: { id: 'stateUndone', cite: '740 ILCS 160/8', url: 'https://www.ilga.gov/documents/legislation/ilcs/documents/074001600K8.htm',
    words: 'avoidance of the transfer or obligation to the extent necessary to satisfy the creditor’s claim', checked: '2026-12-22' }
};
