"""Curated research datasets (governance, timeline, socio-economic, parties, sources).

Every row carries a source and an evidence class. Evidence classes:
  Official record | Independently verified finding | Government-reported claim |
  Political-party claim | Survey estimate | Statistical simulation | Unverified information
Implementation status (governance): Implemented | Partially implemented | Announced | Not implemented | Insufficient evidence
Research cutoff: 2026-12-01.  Run: python3 -I scripts/research_data.py
"""
import csv, json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'data')
VERIFIED_ON = '2026-11-28'  # governance rows; delimitation updated 2026-12-01

S = {  # source register
    'eci23': ('ECI Statistical Report, Telangana Assembly 2023 (Detailed Results; Constituency Data Summary)', 'Election Commission of India', 'https://www.eci.gov.in/statistical-reports', 'Official record'),
    'tcpd': ('Lok Dhaba: Telangana Assembly 2014 and 2018 candidate results', 'TCPD, Ashoka University', 'https://lokdhaba.ashoka.edu.in/', 'Official record (compiled)'),
    'htgeo': ('Telangana Assembly constituency boundaries (GeoJSON, MIT licence)', 'Hindustan Times Labs', 'https://github.com/HindustanTimesLabs/shapefiles/tree/master/state_ut/telangana/assembly', 'Secondary geodata'),
    'wikils24': ('2024 Indian general election in Telangana (ECI figures compiled)', 'Wikipedia', 'https://en.wikipedia.org/wiki/2024_Indian_general_election_in_Telangana', 'Secondary compilation'),
    'wikilocal': ('2026 Telangana local elections (SEC figures compiled)', 'Wikipedia', 'https://en.wikipedia.org/wiki/2026_Telangana_local_elections', 'Secondary compilation'),
    'prs': ('Telangana Budget Analysis 2026-27', 'PRS Legislative Research', 'https://prsindia.org/budgets/states/telangana-budget-analysis-2026-27', 'Independent analysis of official budget'),
    'lokniti': ('Telangana post-poll survey 2023', 'Lokniti-CSDS', 'https://www.lokniti.org/media/PDF-upload/1703572571_80706800_download_report.pdf', 'Survey estimate'),
    'tnm_cag_klis': ('CAG report on Kaleshwaram, Feb 2024', 'The News Minute', 'https://www.thenewsminute.com/amp/story/telangana/kaleshwaram-cost-to-exceed-rs-14-lakh-cr-likely-corruption-of-rs-2600-cr-cag', 'Independent journalism reporting official audit'),
    'ians_ndsa': ('NDSA faults design and construction of Medigadda barrage, Nov 2023', 'IANS', 'https://ianslive.in/ndsa-faults-design-construction-of-medigadda-barrage-of-kaleshwaram--20231103193006', 'Independent journalism reporting official finding'),
    'sf_cag26': ('CAG audit tabled March 2026: fiscal stress and project failures', 'South First', 'https://thesouthfirst.com/telangana/cag-report-flags-deep-fiscal-stress-project-failures-in-telangana', 'Independent journalism reporting official audit'),
    'dh_hc_ghose': ('High Court on Ghose Commission report, Apr 22, 2026', 'Deccan Herald', 'https://www.deccanherald.com/amp/story/india/telangana/relief-for-kcr-harish-rao-as-telangana-high-court-rules-no-action-on-kaleshwaram-commission-report-3976885', 'Independent journalism reporting court ruling'),
    'print_barrage': ('Kaleshwaram barrage repairs to be over by mid-2027: minister', 'ThePrint / PTI', 'https://theprint.in/india/kaleshwaram-barrage-repairs-to-be-over-by-mid-2027-telangana-minister/2978239/', 'Government-reported claim'),
    'sf_speaker': ("Speaker dismisses last two BRS defection petitions", 'South First', 'https://thesouthfirst.com/telangana/a-day-before-sc-hearing-telangana-speaker-dismisses-the-last-two-brs-defection-petitions/', 'Independent journalism'),
    'dc_bcquota': ('Supreme Court dismisses state SLP on BC quota', 'Deccan Chronicle', 'https://deccanchronicle.com/sc-dismisses-states-slp-on-bc-quota', 'Independent journalism reporting court ruling'),
    'sf_group1': ('High Court upholds Group-I results', 'South First', 'https://thesouthfirst.com/telangana/telangana-hc-brings-cheers-to-tgpsc-job-aspirants-upholds-group-i-results/', 'Independent journalism reporting court ruling'),
    'dc_csection': ('Telangana tops C-section deliveries: CAG', 'Deccan Chronicle', 'https://deccanchronicle.com/southern-states/telangana/telangana-tops-c-section-deliveries-cag-report-1813954', 'Independent journalism reporting official audit'),
    'dte_rb': ("Why India's debut farm investment support scheme is leaving out many beneficiaries", 'Down to Earth', 'https://www.downtoearth.org.in/news/agriculture/why-india-s-debut-farm-investment-support-scheme-is-leaving-out-many-beneficiaries-61275', 'Independent journalism'),
    'nl_2bhk': ("KCR's 2BHK housing scheme: an image booster now marred by issues", 'Newslaundry', 'https://www.newslaundry.com/amp/story/2023%2F11%2F23%2Fkcrs-2bhk-housing-scheme-an-image-booster-now-marred-by-issues', 'Independent journalism'),
    'nl_dalit': ("From Dalit Bandhu to land distribution: KCR's Dalit outreach is riddled with flaws", 'Newslaundry', 'https://www.newslaundry.com/2023/11/08/from-dalit-bandhu-to-land-distribution-kcrs-dalit-outreach-is-riddled-with-flaws', 'Independent journalism'),
    'tnm_dalit': ("TNM Poll Watch: KCR's many schemes for Dalits and their faulty implementation", 'The News Minute', 'https://www.thenewsminute.com/telangana/tnm-poll-watch-kcrs-many-schemes-for-dalits-and-their-faulty-implementation', 'Independent journalism'),
    'tnm_ua': ("KCR's proposed unemployment allowance: a dangling carrot or financially feasible?", 'The News Minute', 'https://www.thenewsminute.com/telangana/kcr-s-proposed-unemployment-allowance-dangling-carrot-or-financially-feasible-142897', 'Independent journalism'),
    'tnm_ad': ('Congress ad lists KCR reversals; 12% Muslim quota legislation awaiting Union consent', 'The News Minute', 'https://www.thenewsminute.com/telangana/congress-ad-calls-cm-kcr-dora-and-lists-acts-of-hypocrisy', 'Independent journalism'),
    'cgiar_mk': ('Water impact: 15,000 tanks restored (Mission Kakatiya)', 'CGIAR / ICRISAT', 'https://www.cgiar.org/news-events/news/water-impact-15000-tanks-restored-lives-smallholder-farmers-change', 'Independent research organisation'),
    'sf_it': ('Telangana posts 31.44% growth in IT/ITeS exports in 2022-23', 'South First', 'https://thesouthfirst.com/news/telangana-posts-31-44-growth-in-it-ites-exports-in-2022-23-ktr-terms-state-a-symbol-of-progress', 'Government-reported claim'),
    'nm_1000': ("Congress government's 1,000-day report card", 'NewsMeter', 'https://newsmeter.in/regional/telangana/congress-govts-1000-day-report-card-72k-vacancies-filled-36000-cr-disbursed-under-rythu-bharosa-774574', 'Government-reported claim'),
    'nm_fd': ('Formation Day report card: Rs 20,616 crore loan waiver to Rs 500 LPG', 'NewsMeter', 'https://newsmeter.in/regional/telangana/20616-cr-crop-loan-waiver-to-500-lpg-refill-cm-revanth-presents-report-card-on-telangana-day-769199', 'Government-reported claim'),
    'sf_promises': ('Promises kept, promises broken: how the Congress government has fared (Aug 2026)', 'South First', 'https://thesouthfirst.com/opinion/promises-kept-promises-broken-how-the-congress-government-in-telangana-has-fared/', 'Independent analysis'),
    'sf_2500': ('Congress claims 90 lakh women receive Rs 2,500: the reality', 'South First', 'https://thesouthfirst.com/telangana/congress-claims-90-lakh-women-receive-rs-2500-in-telangana-heres-the-reality/', 'Independent fact-check'),
    'sf_rb12k': ('Cabinet sets Rythu Bharosa at Rs 12,000 from Jan 26, 2025', 'South First', 'https://thesouthfirst.com/telangana/telangana-cabinet-slashes-rythu-bharosa-by-rs-2000-to-pay-rs-12000-each-from-26-january/', 'Independent journalism'),
    'tnm_caste': ("Telangana caste survey: BCs comprise 56% of the state's population", 'The News Minute', 'https://www.thenewsminute.com/telangana/telangana-caste-survey-bcs-comprise-56-of-the-states-population', 'Independent journalism reporting official survey'),
    'tt_borrow': ('Borrowings touch 37.5% of annual target in first quarter, 2026-27', 'Telangana Today', 'https://telanganatoday.com/telangana-borrowings-touch-37-5-per-cent-of-annual-budget-target-in-first-quarter', 'Journalism (BRS-associated outlet) reporting CAG monthly accounts'),
    'sf_sir_draft': ('SIR draft rolls released; 92 lakh electors to receive notices', 'South First', 'https://thesouthfirst.com/telangana/telangana-sir-draft-rolls-released-92-lakh-electors-to-receive-notices/', 'Independent journalism reporting official data'),
    'sf_sir_ext': ('ECI extends SIR timeline in Telangana; final rolls on 30 November', 'South First', 'https://thesouthfirst.com/telangana/eci-extends-sir-timeline-in-telangana-final-electoral-rolls-to-be-published-on-30-november/', 'Independent journalism reporting official schedule'),
    'tt_sir_inel': ('Telangana SIR: 54,863 electors found ineligible for final voter list', 'Telangana Today', 'https://telanganatoday.com/telangana-sir-54863-electors-found-ineligible-for-final-voter-list', 'Journalism reporting CEO data'),
    'tnm_cantt': ('Congress wrests Secunderabad Cantonment seat from BRS', 'The News Minute', 'https://www.thenewsminute.com/telangana/congress-wrests-secunderabad-cantonment-assembly-seat-from-brs', 'Independent journalism'),
    'week_jh': ('Jubilee Hills by-election result', 'The Week / PTI', 'https://www.theweek.in/wire-updates/national/2025/11/14/mds39-tl-bypoll-ld-result.html', 'Independent journalism'),
    'sf_gp': ('Gram panchayat elections 2025: dominance masks challenges for Congress', 'South First', 'https://thesouthfirst.com/opinion/telangana-gram-panchayat-elections-2025-dominance-masks-underlying-challenges-for-the-congress', 'Independent analysis of press tallies'),
    'tnm_urban': ("Data: how Congress's incumbency edge and BJP vote-splitting cinched municipal polls", 'The News Minute', 'https://www.thenewsminute.com/telangana/data-how-congs-incumbency-edge-bjps-vote-splitting-cinched-telangana-municipal-polls', 'Independent data analysis'),
    'sf_raja': ('BJP accepts resignation of MLA T. Raja Singh', 'South First', 'https://thesouthfirst.com/news/bjp-accepts-resignation-of-telangana-mla-t-raja-singh', 'Independent journalism'),
    'sf_kavitha': ("Kavitha launches Telangana Rashtra Sena", 'South First', 'https://thesouthfirst.com/telangana/kavitha-launches-new-party-telangana-rashtra-sena-trs-brs-dubs-it-duplicate/', 'Independent journalism'),
    'siasat_jr': ('T. Jeevan Reddy joins BRS as general secretary', 'Siasat', 'https://www.siasat.com/kcr-welcomes-jeevan-reddy-into-brs-makes-him-general-secretary-3457010/', 'Journalism'),
    'print_surekha': ('Minister Konda Surekha dropped from cabinet', 'ThePrint', 'https://theprint.in/india/telangana-minister-konda-surekha-sacked-from-reddy-cabinet/3032703/', 'Independent journalism'),
    'na_formula': ('Charge sheet filed against KTR in Formula E case', 'News Arena India', 'https://newsarenaindia.com/states/chargesheet-filed-against-ktr-in-formula-e-case/72989', 'Journalism'),
    'etv_sit': ('SIT notice to former CM KCR in phone-tapping case', 'ETV Bharat', 'https://www.etvbharat.com/en/state/sit-issues-notice-to-former-cm-kcr-in-phone-tapping-case-enn26012903026', 'Journalism'),
    'stat_ghmc': ('Telangana reorganises GHMC into three corporations', 'The Statesman', 'https://www.thestatesman.com/india/telangana-reorganises-ghmc-into-three-corporations-ahead-of-civic-polls-1503555354.html', 'Journalism'),
    'air_kancha': ('Supreme Court halts activity on Kancha Gachibowli land', 'All India Radio', 'https://www.newsonair.gov.in/telangana-sc-halts-all-activities-on-controversial-400-acre-kancha-gachibowli-land', 'Public broadcaster'),
    'sf_slbc': ('89 days on, search continues for six trapped in SLBC tunnel', 'South First', 'https://thesouthfirst.com/telangana/89-days-on-search-continues-for-six-trapped-in-slbc-tunnel-collapse/', 'Independent journalism'),
    'sf_hydraa': ('High Court deems HYDRAA legal, greenlights Musi rejuvenation', 'South First', 'https://thesouthfirst.com/telangana/telangana-high-court-deems-hydraa-legal-greenlights-musi-rejuvenation-project/', 'Independent journalism reporting court ruling'),
    'dc_seo26': ('Rangareddy, Hyderabad emerge as richest districts (Socio-Economic Outlook 2026)', 'Deccan Chronicle', 'https://deccanchronicle.com/southern-states/telangana/rangareddy-hyderabad-emerged-as-richest-districts-in-telangana-1945472', 'Government-reported claim (official statistics via press)'),
    'siasat_seo26': ('Hyderabad ranks second among richest districts (SEO 2026 district tables)', 'Siasat', 'https://www.siasat.com/hyderabad-ranks-second-in-list-of-richest-districts-in-telangana-3439137/', 'Government-reported claim (official statistics via press)'),
    'ob_debt': ("Telangana's total debt stands at Rs 8 lakh crore as of Dec 2025: govt report", 'Outlook Business', 'https://www.outlookbusiness.com/economy-and-policy/telanganas-total-debt-stands-at-8-lakh-cr-as-on-dec-2025-govt-report', 'Government-reported claim'),
    'tnm_budget26': ('Telangana presents Rs 3.24 lakh crore budget for 2026-27', 'The News Minute', 'https://www.thenewsminute.com/amp/story/telangana/telangana-presents-rs-324-lakh-crore-budget-for-2026-27', 'Government-reported claim'),
    'tif_reddy': ("Socio-economic underbelly of 'Telangana Rising' (D. Narasimha Reddy)", 'The India Forum', 'https://www.theindiaforum.in/sites/default/files/article_pdf/2026/11/15/1920-1794759159.pdf', 'Independent academic commentary'),
    'hindu_dist': ('Data: districts near the capital have flourished while the periphery lags', 'The Hindu (via inkl)', 'https://www.inkl.com/news/data-in-telangana-districts-near-capital-have-flourished-while-those-in-periphery-lag-behind', 'Independent data journalism'),
    'tt_karnataka': ('Telangana slips to second in per capita income as Karnataka leads (MoSPI 2025-26 AE)', 'Telangana Today', 'https://telanganatoday.com/telangana-slips-to-second-spot-in-per-capita-income-as-karnataka-takes-lead', 'Journalism reporting official statistics'),
    'bb_sc_delim': ('Supreme Court rejects plea seeking delimitation to increase AP and Telangana Assembly seats (Jul 25, 2025)', 'Bar & Bench', 'https://www.barandbench.com/news/supreme-court-rejects-plea-seeking-delimitation-increase-assembly-seats-andhra-pradesh-telangana', 'Independent journalism reporting court ruling'),
    'tnm_sc_delim': ('SC rejects plea on delimitation exercise in AP and Telangana', 'The News Minute', 'https://www.thenewsminute.com/telangana/sc-rejects-plea-on-delimitation-exercise-in-ap-and-telangana', 'Independent journalism reporting court ruling'),
    'dh_tg_res': ('Telangana Assembly adopts resolution against delimitation on population basis', 'Deccan Herald', 'https://www.deccanherald.com/amp/story/india/telangana/telangana-assembly-adopts-resolution-against-taking-up-delimitation-on-population-basis-3465184', 'Independent journalism reporting legislature'),
    'dh_jac': ('Delimitation JAC asks Union government to extend freeze by 25 years', 'Deccan Herald', 'https://www.deccanherald.com/amp/story/india%2Fdelimitation-jac-tells-modi-govt-to-freeze-parliamentary-constituencies-by-25-more-years-3458181', 'Independent journalism'),
    'prs_delim': ('The Delimitation Bill, 2026 (bill track)', 'PRS Legislative Research', 'https://prsindia.org/billtrack/the-delimitation-bill-2026', 'Independent analysis of official bill'),
    'wire_hybrid': ('Revanth Reddy calls on southern states to resist population-based formula (Apr 2026)', 'The Wire', 'https://thewire.in/politics/telangana-cm-revanth-reddy-calls-for-southern-states-to-resist-union-govts-population-based-delimitation-formula', 'Independent journalism'),
    'etv_special': ('Government confident of passing delimitation bill in special session (Nov 28, 2026)', 'ETV Bharat', 'https://www.etvbharat.com/en/bharat/its-all-about-numbers-as-an-apprehensive-nda-govt-desperately-looks-to-get-the-contentious-delimitation-bill-passed-in-parliament-enn26112805562', 'Journalism'),
    'trib_bills': ('Govt set for fresh bid on delimitation, women quota by 2029; Cabinet clears 3 reworked Bills (Nov 27, 2026)', 'The Tribune', 'https://www.tribuneindia.com/news/india/govt-lines-up-3-bills-to-roll-out-womens-quota-expand-house-seats-by-50/', 'Journalism reporting government sources'),
    'trib_states': ('Delimitation after December 3: how many seats will each state get? (Nov 28, 2026)', 'The Tribune', 'https://www.tribuneindia.com/news/india/delimitation-after-december-3-which-state-gets-how-many-seats-850-member-lok-sabha-bigger-assemblies-on-the-cards/', 'Journalism'),
    'ani_ls': ('Lok Sabha passes Constitution (132nd Amendment) Bill and UT Laws (Amendment) Second Bill (Dec 1, 2026)', 'ANI', 'https://aninews.in/news/national/general-news/lok-sabha-passes-constitution-132nd-amendment-bill-and-union-territories-laws-amendment-second-bill-202620261201205644/', 'Journalism reporting legislature'),
    'sf_ls': ('NDA pushes through delimitation and women\'s reservation Bills in Lok Sabha (Dec 1, 2026)', 'South First', 'https://thesouthfirst.com/beyond-south/after-a-day-of-stormy-proceedings-nda-pushes-through-delimitation-and-womens-reservation-bills-in-lok-sabha/', 'Independent journalism reporting legislature'),
    'proj_model': ('Telangana Delimitation Projection Model (2011 Census), built 1 Dec 2026', 'TELANGANA 2028 research', 'https://github.com/saiabhiram369/2028-BRS/blob/main/raw/delimitation_projection_model_2011.xlsx', 'Statistical simulation'),
    'wiki_131': ('Constitution (131st Amendment) Bill, 2026: Lok Sabha vote of Apr 17, 2026', 'Wikipedia (citing PRS and AIR)', 'https://en.wikipedia.org/wiki/Next_Indian_general_election_in_Tamil_Nadu', 'Secondary compilation'),
}

G = []  # governance commitments


def g(gov, sector, commitment, announced, budget, spend, status, beneficiaries, outcome, gap, ev, src):
    G.append(dict(government=gov, sector=sector, commitment=commitment, announced=announced, budget_allocation=budget,
                  actual_expenditure=spend, status=status, reported_beneficiaries=beneficiaries,
                  verified_outcome=outcome, implementation_gap=gap, evidence_class=ev, source_id=src,
                  verified_on=VERIFIED_ON))


B, C = 'BRS (2014–2023)', 'INC (Dec 2023–present)'
NA = 'Insufficient verified data'
# ---------------- BRS government ----------------
g(B, 'Agriculture', 'Rythu Bandhu: per-acre investment support to every landowner', '2018-05', NA, NA, 'Implemented',
  'Over 50 lakh landowners in year one', '79.4% of farm respondents reported benefiting (Lokniti-CSDS 2023 survey)',
  'Paid by land title, not cultivation: tenant farmers excluded; no ceiling for large or absentee owners', 'Survey estimate', 'dte_rb')
g(B, 'Agriculture', 'Rythu Bima: Rs 5 lakh life cover for farmer families', '2018-08', NA, NA, 'Implemented', NA,
  'No independent evaluation found', 'Covers landowners only; tenants and farm workers excluded', 'Government-reported claim', 'dte_rb')
g(B, 'Drinking water', 'Mission Bhagiratha: treated piped water to every household', '2016', NA, NA, 'Implemented',
  'State reports universal household tap coverage', 'Service levels (hours of supply, water quality) not independently audited in sources found',
  'Publish service-level data to make the coverage claim verifiable', 'Government-reported claim', 'lokniti')
g(B, 'Irrigation', 'Mission Kakatiya: restore 46,531 minor irrigation tanks', '2015', NA, NA, 'Partially implemented',
  '15,000+ tanks restored in phases 1–2 by 2018', 'ICRISAT and CEGA/ATAI impact studies commissioned; published final results not located',
  'Remaining tanks and silt-removal verification', 'Independently verified finding', 'cgiar_mk')
g(B, 'Irrigation', 'Kaleshwaram Lift Irrigation Scheme', '2016', 'Rs 81,911 crore (original estimate)', 'Projected above Rs 1.47 lakh crore (CAG)',
  'Partially implemented', NA, 'CAG (Feb 2024): benefit-cost ratio 0.52; 64.3% of spending via off-budget loans. NDSA bars operating Medigadda, Annaram and Sundilla barrages until rehabilitation',
  'Medigadda piers sank Oct 21, 2023; rehabilitation targeted for mid-2027', 'Independently verified finding', 'tnm_cag_klis')
g(B, 'Health', 'KCR Kits: cash and kit to raise institutional deliveries', '2017-06', NA, NA, 'Implemented', 'Statewide',
  'Institutional deliveries 97% vs 88% nationally (CAG)', 'C-section share 60.7% (NFHS-5) vs 21.5% nationally', 'Independently verified finding', 'dc_csection')
g(B, 'Social welfare', 'Aasara pensions for elderly, widows, disabled and others', '2014-11', NA, NA, 'Implemented', NA,
  '50.8% of survey respondents reported benefiting (Lokniti-CSDS 2023)', 'Fiscal weight; competing enhancement promises', 'Survey estimate', 'lokniti')
g(B, 'Industry', 'TS-iPASS single-window industrial clearance', '2014', NA, NA, 'Implemented', 'Investment and job totals are state claims',
  'CAG: TSIIC allotted 20 acres at Rs 40 lakh/acre against ~Rs 2.13 crore market rate (undue benefit Rs 34.6 crore)',
  'Independent employment evaluation not found', 'Independently verified finding', 'sf_cag26')
g(B, 'Information technology', 'Grow IT/ITeS exports and employment', '2014', NA, NA, 'Implemented',
  '9.06 lakh IT jobs (2022–23, state IT department)', 'Exports Rs 2,41,275 crore in 2022–23 (state figure)', 'Concentrated in western Hyderabad',
  'Government-reported claim', 'sf_it')
g(B, 'Housing', '2BHK Dignity Housing: 2.93 lakh free houses', '2015', NA, NA, 'Partially implemented', '~1.42 lakh built and allocated by Nov 2023',
  NA, 'Distant sites, missing services, lottery selection, favouritism allegations', 'Independently verified finding', 'nl_2bhk')
g(B, 'Social welfare', 'Dalit Bandhu: Rs 10 lakh grant per SC family', '2021-08', NA, NA, 'Partially implemented', NA,
  '12.3% of SC respondents reported benefiting (Lokniti-CSDS 2023)', 'Narrow reach; selection seen as discretionary', 'Survey estimate', 'nl_dalit')
g(B, 'Social welfare', 'Three acres of farmland to landless Dalit families (2014 manifesto)', '2014', NA, NA, 'Partially implemented', NA,
  NA, 'Coverage small relative to the promise; exact number of beneficiaries not verified', 'Independently verified finding', 'tnm_dalit')
g(B, 'Employment', 'Unemployment allowance of Rs 3,016 a month (2018 manifesto)', '2018-09', NA, NA, 'Not implemented', NA, NA,
  'Never introduced during the 2018–2023 term', 'Independently verified finding', 'tnm_ua')
g(B, 'Social justice', '12% reservation for Muslims', '2014', NA, NA, 'Not implemented', NA, NA,
  'State legislation passed in 2017; Union government did not give consent', 'Independently verified finding', 'tnm_ad')
g(B, 'Public finance', 'Fiscal management, 2014–2023', '2014', NA, NA, 'Insufficient evidence', NA,
  'Revenue receipts fell short of budget by ~21% a year on average (2015–16 to 2023–24, PRS). CAG: 65% of guaranteed loans went to two SPVs including KIPCL',
  'Guarantees reached Rs 2.41 lakh crore (~14% of GSDP) by 2024–25, outside headline debt', 'Independently verified finding', 'prs')
# ---------------- INC government ----------------
g(C, 'Social welfare', 'Mahalakshmi: free bus travel for women', '2023-12', 'Rs 4,305 crore (2026–27 BE)', NA, 'Implemented',
  '335 crore trips (Aug 2026)', '~Rs 11,000 crore saved by women (government figure)', 'Reimbursement to TGSRTC and fleet adequacy not independently reported',
  'Government-reported claim', 'nm_1000')
g(C, 'Social welfare', 'Mahalakshmi: Rs 2,500 a month to women', '2023-11', 'None identified', NA, 'Not implemented', NA, NA,
  'Largest unmet guarantee; a claim that 90 lakh women receive it was contradicted', 'Independently verified finding', 'sf_2500')
g(C, 'Social welfare', 'Rs 500 LPG cylinder', '2023-11', 'Within six guarantees (Rs 50,713 crore)', NA, 'Partially implemented',
  '42.9 lakh families (June 2026)', NA, 'Eligibility narrower than all households', 'Government-reported claim', 'nm_fd')
g(C, 'Electricity', 'Gruha Jyothi: 200 free power units', '2023-11', 'Within six guarantees', NA, 'Implemented', '53.09 lakh households', NA,
  'Adds to discom subsidy burden (PRS)', 'Government-reported claim', 'nm_fd')
g(C, 'Agriculture', 'Rythu Bharosa: Rs 15,000 per acre per year', '2023-11', 'Rs 18,000 crore (2026–27 BE)', 'Rs 27,529 crore (June 2026) / Rs 36,000 crore (Aug 2026), both official',
  'Partially implemented', NA, NA, 'Paid at Rs 12,000 per acre from Jan 26, 2025 (20% below promise); official totals inconsistent', 'Independently verified finding', 'sf_rb12k')
g(C, 'Agriculture', 'Rs 12,000 a year to landless farm labourers', '2023-11', NA, NA, 'Partially implemented', NA, NA, 'Coverage not published',
  'Insufficient verified data', 'sf_promises')
g(C, 'Agriculture', 'Crop loan waiver up to Rs 2 lakh', '2023-11', NA, 'Rs 20,616 crore', 'Implemented', '~25 lakh farmers', NA,
  'Below the ~Rs 31,000 crore cited at launch; exclusion complaints', 'Government-reported claim', 'nm_fd')
g(C, 'Agriculture', 'Rs 500 per quintal bonus on fine paddy', '2023-11', NA, NA, 'Implemented', NA, 'Record procurement claimed', 'Coarse varieties excluded',
  'Government-reported claim', 'sf_promises')
g(C, 'Housing', 'Indiramma houses, Rs 5 lakh each', '2023-11', 'Rs 5,500 crore (2026–27 BE)', NA, 'Partially implemented',
  '4.5 lakh sanctioned; ~1 lakh completed by June 2026', NA, 'Annual allocation is about a quarter of the Rs 22,500 crore programme cost', 'Government-reported claim', 'prs')
g(C, 'Social welfare', 'Cheyutha pensions raised to Rs 4,000', '2023-11', 'Rs 14,861 crore (pensions, 2026–27 BE)', NA, 'Not implemented', NA, NA,
  'Rate increase not funded', 'Independently verified finding', 'sf_promises')
g(C, 'Education', 'Rs 5 lakh Vidya Bharosa card for students', '2023-11', NA, NA, 'Not implemented', NA, NA, 'Not issued', 'Independently verified finding', 'sf_promises')
g(C, 'Employment', 'Rs 4,000 unemployment allowance', '2023-11', NA, NA, 'Not implemented', NA, NA, 'Not in the 2026–27 budget', 'Independently verified finding', 'sf_promises')
g(C, 'Employment', '2 lakh government jobs in the first year', '2023-11', NA, NA, 'Partially implemented', '67,763 posts filled (June 2026), many from earlier notifications',
  NA, '~1.3 lakh short; Group-I results restored by High Court only on Feb 5, 2026', 'Government-reported claim', 'nm_fd')
g(C, 'Health', 'Rajiv Aarogyasri cover raised to Rs 10 lakh', '2023-12', NA, NA, 'Implemented', NA, 'Cover limit doubled', 'Empanelment and claims data not published',
  'Government-reported claim', 'sf_promises')
g(C, 'Social justice', 'Caste survey and 42% BC reservation in local bodies', '2023-11', NA, NA, 'Partially implemented',
  'Survey done (Nov–Dec 2024): BCs 56.33% incl. BC Muslims', NA, 'GO 9 (Sept 2025) stayed by High Court; Supreme Court declined to interfere (Oct 16, 2025)',
  'Independently verified finding', 'dc_bcquota')
g(C, 'Public finance', 'Fiscal management, Dec 2023–present', '2023-12', 'Rs 3,01,209 crore total expenditure (2026–27 BE)', NA, 'Insufficient evidence', NA,
  'Revenue balance moved from a Rs 779 crore surplus (2023–24) to a Rs 9,420 crore deficit (2024–25) (CAG). Q1 2026–27 borrowing was 37.5% of the annual target',
  'Outstanding liabilities 28.7% of GSDP (2026–27 BE); guarantees Rs 2,41,743 crore', 'Independently verified finding', 'prs')

E = []  # timeline


def e(date, headline, detail, institution, ev, src, cat):
    E.append(dict(date=date, headline=headline, detail=detail, institution=institution, evidence_class=ev, source_id=src, category=cat))


e('2014-06-02', 'Telangana becomes India\'s 29th state', 'K. Chandrashekar Rao sworn in as first Chief Minister after TRS wins 63 of 119 seats', 'Government of India', 'Official record', 'tcpd', 'Government')
e('2014-05-16', 'First Telangana Assembly results', 'TRS 63, INC 21, TDP 15, AIMIM 7, BJP 5 (contested as part of united Andhra Pradesh poll)', 'Election Commission of India', 'Official record', 'tcpd', 'Election')
e('2018-12-11', 'Second Assembly results after early dissolution', 'TRS 88, INC 19, AIMIM 7, TDP 2, BJP 1', 'Election Commission of India', 'Official record', 'tcpd', 'Election')
e('2019-05-23', 'Lok Sabha 2019 results', 'TRS 9, BJP 4, INC 3, AIMIM 1 of 17 seats', 'Election Commission of India', 'Official record', 'wikils24', 'Election')
e('2023-10-21', 'Medigadda barrage piers sink', 'Damage at the Kaleshwaram project\'s Medigadda barrage; NDSA later faults design and construction', 'National Dam Safety Authority', 'Independently verified finding', 'ians_ndsa', 'Governance')
e('2023-12-03', 'Assembly results: INC 64, BRS 39', 'BJP 8, AIMIM 7, CPI 1', 'Election Commission of India', 'Official record', 'eci23', 'Election')
e('2023-12-07', 'A. Revanth Reddy sworn in as Chief Minister', 'First Congress government in Telangana', 'Government of Telangana', 'Official record', 'eci23', 'Government')
e('2024-02-15', 'CAG report on Kaleshwaram tabled', 'Benefit-cost ratio 0.52; cost projected above Rs 1.47 lakh crore', 'Comptroller and Auditor General', 'Independently verified finding', 'tnm_cag_klis', 'Audit')
e('2024-03-14', 'Kaleshwaram inquiry commission constituted', 'Justice P.C. Ghose commission appointed', 'Government of Telangana', 'Official record', 'dh_hc_ghose', 'Governance')
e('2024-03-15', 'ED arrests K. Kavitha in Delhi excise case', 'Arrest two months before the Lok Sabha poll', 'Enforcement Directorate', 'Independently verified finding', 'wikils24', 'Legal')
e('2024-05-13', 'Lok Sabha poll and Secunderabad Cantonment by-election', 'INC\'s Sri Ganesh wins Cantonment (53,651); BJP 40,445; BRS 34,462', 'Election Commission of India', 'Independently verified finding', 'tnm_cantt', 'Election')
e('2024-06-04', 'Lok Sabha 2024 results: INC 8, BJP 8, BRS 0', 'AIMIM retains Hyderabad', 'Election Commission of India', 'Official record', 'wikils24', 'Election')
e('2024-07-18', 'Crop loan waiver payments begin', 'Paid in phases through August 2024; Rs 20,616 crore reported', 'Government of Telangana', 'Government-reported claim', 'nm_fd', 'Policy')
e('2024-12-19', 'ACB registers Formula E case against KTR', 'Charge sheet filed Mar 24, 2026', 'Anti-Corruption Bureau', 'Independently verified finding', 'na_formula', 'Legal')
e('2025-01-26', 'Rythu Bharosa begins at Rs 12,000 per acre', 'Below the Rs 15,000 promised', 'Government of Telangana', 'Independently verified finding', 'sf_rb12k', 'Policy')
e('2025-02-02', 'Caste survey results released', 'BCs 56.33% of population including BC Muslims', 'Government of Telangana', 'Official record', 'tnm_caste', 'Policy')
e('2025-02-22', 'SLBC tunnel collapse', 'Eight workers trapped; search continued for months', 'Government of Telangana', 'Independently verified finding', 'sf_slbc', 'Governance')
e('2025-04-03', 'Supreme Court halts Kancha Gachibowli clearing', '400-acre site near University of Hyderabad', 'Supreme Court of India', 'Official record', 'air_kancha', 'Court')
e('2025-06-30', 'T. Raja Singh quits BJP', 'Goshamahal MLA becomes unattached', 'Telangana Legislative Assembly', 'Independently verified finding', 'sf_raja', 'Legislature')
e('2025-07-31', 'Ghose Commission submits Kaleshwaram report', 'Holds former CM responsible for serious lapses', 'Commission of Inquiry', 'Official record', 'dh_hc_ghose', 'Governance')
e('2025-09-02', 'K. Kavitha suspended from BRS', 'Later launches Telangana Rashtra Sena (Apr 25, 2026)', 'Bharat Rashtra Samithi', 'Independently verified finding', 'sf_kavitha', 'Party')
e('2025-10-16', 'Supreme Court declines to lift stay on 42% BC quota', 'Local polls allowed under the 50% cap', 'Supreme Court of India', 'Official record', 'dc_bcquota', 'Court')
e('2025-11-14', 'Congress wins Jubilee Hills by-election', 'V. Naveen Yadav 98,988; BRS 74,259; BJP 17,061 (deposit lost)', 'Election Commission of India', 'Independently verified finding', 'week_jh', 'Election')
e('2025-12-17', 'Gram panchayat elections conclude', 'Non-party contests; press tallies: INC-backed ~53%, BRS-backed ~27% of sarpanch posts', 'Telangana State Election Commission', 'Unverified information', 'sf_gp', 'Election')
e('2026-01-29', 'SIT notice to KCR in phone-tapping case', 'Investigation by Special Investigation Team', 'Telangana Police SIT', 'Independently verified finding', 'etv_sit', 'Legal')
e('2026-02-05', 'High Court restores TGPSC Group-I results', '563 posts finalised', 'High Court of Telangana', 'Official record', 'sf_group1', 'Court')
e('2026-02-13', 'Urban local body results', 'INC 39.1% (1,537 wards), BRS 28.8% (781), BJP 15.7% (336); GHMC split into three corporations', 'Telangana State Election Commission', 'Official record', 'wikilocal', 'Election')
e('2026-03-11', 'Speaker dismisses last defection petitions', '10 BRS-elected MLAs aligned with INC remain BRS members on the Assembly\'s books', 'Speaker, Telangana Legislative Assembly', 'Official record', 'sf_speaker', 'Legislature')
e('2026-03-30', 'CAG audit and 2024–25 Finance Accounts tabled', 'Revenue deficit Rs 9,420 crore; 11 of 18 audited enterprises loss-making', 'Comptroller and Auditor General', 'Independently verified finding', 'sf_cag26', 'Audit')
e('2026-04-20', 'T. Jeevan Reddy joins BRS', 'Former Congress minister made general secretary', 'Bharat Rashtra Samithi', 'Independently verified finding', 'siasat_jr', 'Party')
e('2026-04-22', 'High Court rules Ghose Commission findings inoperative against KCR and Harish Rao', 'Procedural ruling (no hearing under Section 8B); does not clear design or finances', 'High Court of Telangana', 'Official record', 'dh_hc_ghose', 'Court')
e('2026-06-02', 'Formation Day report card', 'Government reports Rs 20,616 crore loan waiver and 67,763 posts filled', 'Government of Telangana', 'Government-reported claim', 'nm_fd', 'Policy')
e('2026-08-17', 'SIR draft electoral roll published', '73.39 lakh electors removed under ASDD category; 92.87 lakh flagged for notices', 'Chief Electoral Officer, Telangana', 'Official record', 'sf_sir_draft', 'Electoral roll')
e('2026-08-31', '1,000-day report card', 'Government claims 70,000–72,000 posts filled and Rs 36,000 crore under Rythu Bharosa', 'Government of Telangana', 'Government-reported claim', 'nm_1000', 'Policy')
e('2026-09-03', 'Minister Konda Surekha dropped from cabinet', 'TPCC disciplinary notice', 'Government of Telangana', 'Independently verified finding', 'print_surekha', 'Government')
e('2026-10-30', 'ECI moves SIR final roll to November 30', 'Claims and objections extended to November 26', 'Election Commission of India', 'Official record', 'sf_sir_ext', 'Electoral roll')
e('2026-11-15', 'SIR hearings: 91.72 lakh noticed electors cleared, 54,863 found ineligible', 'CEO data ahead of final publication', 'Chief Electoral Officer, Telangana', 'Official record', 'tt_sir_inel', 'Electoral roll')
e('2025-03-22', 'Joint Action Committee on fair delimitation meets in Chennai', 'Telangana CM and BRS working president attend; JAC seeks a 25-year extension of the freeze on Lok Sabha seats', 'Inter-state forum', 'Independently verified finding', 'dh_jac', 'Delimitation')
e('2025-03-27', 'Telangana Assembly resolution on delimitation', 'Opposes population-only Lok Sabha delimitation; urges Assembly seats be raised from 119 to 153 under the AP Reorganisation Act', 'Telangana Legislative Assembly', 'Independently verified finding', 'dh_tg_res', 'Delimitation')
e('2025-07-25', 'Supreme Court rejects plea for Assembly delimitation in AP and Telangana', 'Section 26 of the AP Reorganisation Act is subject to Article 170(3): no readjustment before the first census after 2026', 'Supreme Court of India', 'Official record', 'bb_sc_delim', 'Delimitation')
e('2026-04-16', 'Delimitation bills introduced in Lok Sabha', 'Constitution (131st Amendment) Bill would raise the Lok Sabha cap from 550 to 850 and allow delimitation on the 2011 census', 'Parliament of India', 'Official record', 'prs_delim', 'Delimitation')
e('2026-04-17', 'Constitution (131st Amendment) Bill fails in Lok Sabha', '298 votes for, 230 against, short of the special majority; Delimitation Bill becomes infructuous', 'Parliament of India', 'Official record', 'prs_delim', 'Delimitation')
e('2026-11-27', 'Cabinet clears reworked delimitation bills', 'Delimitation (Second) Bill and Constitution (132nd Amendment) Bill: Lok Sabha and Assembly seats up 50% in every state; Lok Sabha capped at 850 until 2051; Assemblies capped at 650; 2011 census; 33% of seats for women by 2029', 'Union Cabinet', 'Independently verified finding', 'trib_bills', 'Delimitation')
e('2026-11-30', 'Reconvened Parliament session takes up delimitation bills', 'Lok Sabha debates the Constitution (132nd Amendment), Delimitation (Second) and UT Laws (Amendment) Second Bills', 'Parliament of India', 'Independently verified finding', 'trib_bills', 'Delimitation')
e('2026-12-01', 'Lok Sabha passes the delimitation and women\'s reservation bills', 'Constitution (132nd Amendment) Bill passed with a two-thirds majority; Delimitation (Second) Bill 363–166 (1 abstention). Rajya Sabha vote and ratification by at least half the state legislatures still needed', 'Parliament of India', 'Independently verified finding', 'sf_ls', 'Delimitation')
e('2026-11-30', 'SIR final electoral roll due', 'Scheduled; not yet published at research cutoff', 'Election Commission of India', 'Official record', 'sf_sir_ext', 'Scheduled')

SOC = []  # socio-economic indicators


def s(theme, indicator, value, unit, period, geography, resolution, ev, src, note=''):
    SOC.append(dict(theme=theme, indicator=indicator, value=value, unit=unit, period=period, geography=geography,
                    resolution=resolution, evidence_class=ev, source_id=src, note=note))


s('Economy', 'GSDP at current prices', 17.82, 'Rs lakh crore', '2025–26 (provisional advance)', 'Telangana', 'State', 'Government-reported claim', 'ob_debt', 'Growth 10.7% vs 8.0% nationally')
s('Economy', 'GSDP at current prices', 16.12, 'Rs lakh crore', '2024–25', 'Telangana', 'State', 'Government-reported claim', 'dc_seo26')
s('Economy', 'Per capita income', 418931, 'Rs', '2025–26 (PAE)', 'Telangana', 'State', 'Government-reported claim', 'tnm_budget26', 'National: Rs 2,19,575')
s('Economy', 'Per capita income', 219575, 'Rs', '2025–26', 'India', 'National', 'Government-reported claim', 'tnm_budget26')
s('Economy', 'Per capita income', 380031, 'Rs', '2024–25', 'Telangana', 'State', 'Government-reported claim', 'siasat_seo26')
s('Economy', 'Per capita income', 347229, 'Rs', '2023–24', 'Telangana', 'State', 'Government-reported claim', 'siasat_seo26')
s('Economy', 'Rank in per capita income among major states', 2, 'rank', '2025–26 (MoSPI AE)', 'Telangana', 'State', 'Government-reported claim', 'tt_karnataka', 'Karnataka Rs 4.33 lakh vs Telangana Rs 4.18 lakh')
s('Public finance', 'Total debt incl. entities and guarantees', 8.0, 'Rs lakh crore', 'Dec 2025', 'Telangana', 'State', 'Government-reported claim', 'ob_debt')
s('Public finance', 'Outstanding liabilities', 28.7, '% of GSDP', '2026–27 BE', 'Telangana', 'State', 'Independently verified finding', 'prs')
s('Public finance', 'Guarantees to state enterprises', 241743, 'Rs crore', 'Feb 28, 2026', 'Telangana', 'State', 'Independently verified finding', 'prs', '~14% of GSDP')
s('Public finance', 'Fiscal deficit', 3.0, '% of GSDP', '2026–27 BE', 'Telangana', 'State', 'Independently verified finding', 'prs', '2025–26 RE overshot to 3.2%')
s('Public finance', 'Cost of six guarantees', 50713, 'Rs crore', '2026–27 BE', 'Telangana', 'State', 'Independently verified finding', 'prs', '~21% of revenue receipts')
s('Public finance', 'Revenue receipts vs budget, average shortfall', -21, '%', '2015–16 to 2023–24', 'Telangana', 'State', 'Independently verified finding', 'prs')
s('Public finance', 'Subsidies and transfers', 5.2, '% of GSDP', '2024–25', 'Telangana', 'State', 'Independently verified finding', 'prs', 'Up from 3% in 2017–18')
s('Health', 'Institutional deliveries', 97, '%', 'CAG audit period', 'Telangana', 'State', 'Independently verified finding', 'dc_csection', 'India 88%')
s('Health', 'Caesarean deliveries', 60.7, '% of deliveries', 'NFHS-5 (2019–21)', 'Telangana', 'State', 'Independently verified finding', 'dc_csection', 'India 21.5%')
s('Health', 'Shortage of Community Health Centres', 69, '%', 'CAG audit to Mar 2022', 'Telangana', 'State', 'Independently verified finding', 'sf_cag26')
s('Education', 'Per capita budgetary spending on education vs all-India', -38, '%', 'Recent years (author analysis)', 'Telangana', 'State', 'Independently verified finding', 'tif_reddy', 'Academic commentary')
DIST_PCI = [('Rangareddy', 1129735, 341080), ('Hyderabad', 476679, 225860), ('Sangareddy', 394587, 74194), ('Medchal-Malkajgiri', 381506, 116133),
            ('Bhadradri Kothagudem', 369420, 48354), ('Mahabubnagar', 336898, None), ('Mulugu', 335509, None), ('Yadadri Bhuvanagiri', 335264, None),
            ('Nalgonda', 330216, 64219), ('Medak', 329209, None)]
for d, pci, gddp in DIST_PCI:
    s('Regional economy', 'District per capita income', pci, 'Rs', 'SEO 2026 district estimates', d, 'Present-day district (33)', 'Government-reported claim', 'siasat_seo26',
      'Top 10 published in press; remaining 23 districts: insufficient verified data')
    if gddp:
        s('Regional economy', 'Gross District Domestic Product', gddp, 'Rs crore', '2024–25 (FRE)', d, 'Present-day district (33)', 'Government-reported claim', 'siasat_seo26')
for d, gddp in [('Nizamabad', 49974), ('Khammam', 47184), ('Suryapet', 38865), ('Siddipet', 37495)]:
    s('Regional economy', 'Gross District Domestic Product', gddp, 'Rs crore', '2024–25 (FRE)', d, 'Present-day district (33)', 'Government-reported claim', 'siasat_seo26')
s('Regional economy', 'Lowest district per capita income (named)', 180241, 'Rs', '2023–24', 'Vikarabad', 'Present-day district (33)', 'Government-reported claim', 'siasat_seo26', 'Rangareddy Rs 9,46,862 the same year')

PARTIES = {
    'INC': {'name': 'Indian National Congress', 'founded': '1885 (national)', 'role_now': 'Governing party since Dec 7, 2023; Chief Minister A. Revanth Reddy',
            'alliances': '2018: Praja Kutami with TDP, CPI and TJS. 2023: seat arrangement with CPI (Kothagudem)',
            'facts': ['Won 21 (2014), 19 (2018) and 64 (2023) Assembly seats', 'Won both by-elections held since 2023 (Secunderabad Cantonment, Jubilee Hills)',
                      'Twelve of its MLAs merged with TRS in 2019 (TNM)'],
            'stated_positions': 'Six guarantees (2023 manifesto); caste survey and 42% BC quota', 'record_section': 'INC (Dec 2023–present)'},
    'BRS': {'name': 'Bharat Rashtra Samithi (formerly Telangana Rashtra Samithi)', 'founded': '2001 as TRS; renamed BRS in 2022',
            'role_now': 'Principal opposition; governed 2014–2023 under K. Chandrashekar Rao',
            'alliances': 'Contested 2014, 2018 and 2023 Assembly polls without a pre-poll alliance',
            'facts': ['Won 63 (2014), 88 (2018) and 39 (2023) Assembly seats', 'Won 9 of 17 Lok Sabha seats in 2019 and none in 2024',
                      'Lost two seats in by-elections since 2023; 10 MLAs elected on its ticket aligned with INC (still BRS on the Assembly\'s books)'],
            'stated_positions': 'Statehood-era water, power and welfare programmes; opposes the Congress government\'s record on guarantees',
            'record_section': 'BRS (2014–2023)'},
    'BJP': {'name': 'Bharatiya Janata Party', 'founded': '1980 (national)', 'role_now': 'Opposition in the Assembly; governs at the Union level',
            'alliances': '2014: with TDP. 2023: seat arrangement with Jana Sena',
            'facts': ['Won 5 (2014), 1 (2018) and 8 (2023) Assembly seats', 'Won 8 of 17 Lok Sabha seats in 2024 with 35.2% of the vote',
                      'Its Lok Sabha share has been 2.5 to 2.8 times its Assembly share in both cycles'],
            'stated_positions': 'National party platform; no Telangana governance record to assess', 'record_section': None},
    'AIMIM': {'name': 'All India Majlis-e-Ittehadul Muslimeen', 'founded': '1927 as MIM', 'role_now': 'Holds 7 Hyderabad Assembly seats and the Hyderabad Lok Sabha seat',
              'alliances': 'No formal pre-poll alliance in the Assembly elections covered',
              'facts': ['Won 7 Assembly seats in each of 2014, 2018 and 2023', 'Contested 20 seats (2014), 8 (2018) and 9 (2023)',
                        'Retained Hyderabad Lok Sabha seat in 2019 and 2024'],
              'stated_positions': 'Hyderabad-centred representation', 'record_section': None},
}

BYE = [
    dict(ac=71, constituency='Secunderabad Cantonment (SC)', date='2024-05-13', vacancy='Death of BRS MLA G. Lasya Nanditha (Feb 23, 2024)',
         winner='N. Sri Ganesh', winner_party='INC', winner_votes=53651, runner_party='BJP', runner_votes=40445, brs_position='Third', brs_votes=34462, source_id='tnm_cantt'),
    dict(ac=61, constituency='Jubilee Hills', date='2025-11-11', vacancy='Death of BRS MLA Maganti Gopinath (June 2025)',
         winner='V. Naveen Yadav', winner_party='INC', winner_votes=98988, runner_party='BRS', runner_votes=74259, brs_position='Second', brs_votes=74259, source_id='week_jh'),
]
COMPOSITION = [
    dict(party='INC', won_2023=64, change='+2 (by-elections)', recorded_now=66, note='10 BRS-elected MLAs also sit with the government side'),
    dict(party='BRS', won_2023=39, change='−2 (by-elections)', recorded_now=37, note='Officially recorded; 27 function with the party, 10 aligned with INC but not disqualified'),
    dict(party='BJP', won_2023=8, change='−1', recorded_now=7, note='T. Raja Singh (Goshamahal) left BJP on June 30, 2025'),
    dict(party='AIMIM', won_2023=7, change='0', recorded_now=7, note=''),
    dict(party='CPI', won_2023=1, change='0', recorded_now=1, note='Allied with INC'),
    dict(party='Unattached', won_2023=0, change='+1', recorded_now=1, note='T. Raja Singh'),
]
LS24 = [  # 2024 Lok Sabha by PC: (pc, winner_2019, winner_2024, winner_name, runner_2024, margin_pts)
    ('Adilabad (ST)', 'BJP', 'BJP', 'G. Nagesh', 'INC', 7.3), ('Peddapalle (SC)', 'BRS', 'INC', 'Gaddam Vamsi Krishna', 'BJP', 12.0),
    ('Karimnagar', 'BJP', 'BJP', 'Bandi Sanjay Kumar', 'INC', 17.2), ('Nizamabad', 'BJP', 'BJP', 'Dharmapuri Arvind', 'INC', 8.9),
    ('Zahirabad', 'BRS', 'INC', 'Suresh Shetkar', 'BJP', 3.7), ('Medak', 'BRS', 'BJP', 'Raghunandan Rao', 'INC', 2.2),
    ('Malkajgiri', 'INC', 'BJP', 'Eatala Rajender', 'INC', 20.3), ('Secunderabad', 'BJP', 'BJP', 'G. Kishan Reddy', 'INC', 4.8),
    ('Hyderabad', 'AIMIM', 'AIMIM', 'Asaduddin Owaisi', 'BJP', 31.3), ('Chevella', 'BRS', 'BJP', 'Konda Vishweshwar Reddy', 'INC', 10.3),
    ('Mahbubnagar', 'BRS', 'BJP', 'D.K. Aruna', 'INC', 0.4), ('Nagarkurnool (SC)', 'BRS', 'INC', 'Mallu Ravi', 'BJP', 7.7),
    ('Nalgonda', 'INC', 'INC', 'K. Raghuveer Reddy', 'BJP', 43.2), ('Bhongir', 'INC', 'INC', 'Chamala Kiran Kumar Reddy', 'BJP', 15.9),
    ('Warangal (SC)', 'BRS', 'INC', 'Kadiyam Kavya', 'BJP', 17.4), ('Mahabubabad (ST)', 'BRS', 'INC', 'Balram Naik', 'BRS', 31.5),
    ('Khammam', 'BRS', 'INC', 'R. Raghuram Reddy', 'BRS', 37.4),
]


DELIM = {
 'as_of': '2026-12-01',
 'assembly': {
  'current_seats': 119, 'basis': '2008 delimitation (2001 census) of the undivided state; total frozen by Article 170(3)',
  'statutory_target': 153, 'statute': 'Section 26, Andhra Pradesh Reorganisation Act, 2014 (subject to Article 170)',
  'status': 'Frozen under current law: no change before the first census after 2026 (Supreme Court, Jul 25, 2025)',
  'proposed_rule': 'Reworked bills cleared by the Cabinet on Nov 27, 2026 would raise every state Assembly by 50% (cap 650 MLAs), using the 2011 census',
  'projection': 'About 179 seats (119 + 50%, rounded; platform arithmetic). Some reports cite 182 (26 Lok Sabha seats × 7 segments). No official Telangana figure published.',
  'source_id': 'trib_bills'},
 'lok_sabha': {
  'current_seats': 17, 'basis': 'State allocation frozen on the 1971 census; boundaries from the 2008 delimitation',
  'proposed_seats': 26, 'proposal': 'Uniform 50% increase in every state; Lok Sabha capped at 850 (815 states, 35 UTs) and frozen until 2051',
  'status': 'Passed by the Lok Sabha on Dec 1, 2026 (amendment by two-thirds; Delimitation Bill 363–166). Needs the Rajya Sabha, ratification by at least half the state legislatures, and the President\'s assent',
  'source_id': 'sf_ls'},
 'positions': [
  {'actor': 'Government of Telangana / INC', 'position': 'Opposes population-only allocation; proposed a hybrid model and wider consultation (Apr 2026); wants Assembly seats raised to 153', 'evidence_class': 'Political-party claim', 'source_id': 'wire_hybrid'},
  {'actor': 'Telangana Legislative Assembly', 'position': 'Resolution (Mar 2025) against population-based Lok Sabha delimitation and for 153 Assembly seats', 'evidence_class': 'Official record', 'source_id': 'dh_tg_res'},
  {'actor': 'BRS', 'position': 'Working president K.T. Rama Rao attended the Chennai JAC opposing population-only delimitation (Mar 2025)', 'evidence_class': 'Independently verified finding', 'source_id': 'dh_jac'},
  {'actor': 'Union government / BJP', 'position': 'Says a uniform 50% increase keeps every state\'s share: the five southern states would hold 195 of the Lok Sabha seats (23.87%, against 23.76% today)', 'evidence_class': 'Political-party claim', 'source_id': 'trib_bills'},
 ],
 'limits': ['The bills had passed only the Lok Sabha at the research cutoff; all new seat numbers are projections.',
            'The Telangana Assembly figure (about 179, or 182 in some reports) is arithmetic, not an official allocation.',
            'No boundaries exist for an enlarged Assembly; current results are not mapped onto new seats.',
            'Reserved-seat counts, and the new 33% reservation for women, depend on how the commission applies the 2011 census.'],
}


def write(name, rows):
    with open(os.path.join(OUT, name), 'w', newline='') as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)


def main():
    for i, r in enumerate(G, 1): r['id'] = i
    for i, r in enumerate(sorted(E, key=lambda r: r['date']), 1): r['id'] = i
    write('governance_commitments.csv', [{'id': r['id'], **{k: v for k, v in r.items() if k != 'id'}} for r in G])
    write('timeline.csv', [{'id': r['id'], **{k: v for k, v in r.items() if k != 'id'}} for r in sorted(E, key=lambda r: r['date'])])
    write('socioeconomic_indicators.csv', SOC)
    write('by_elections.csv', BYE)
    write('assembly_composition.csv', COMPOSITION)
    write('lok_sabha_2024_pc.csv', [dict(pc=a, winner_2019=b, winner_2024=c, mp_2024=d, runner_2024=e_, margin_pts=f) for a, b, c, d, e_, f in LS24])
    write('sources.csv', [dict(id=k, title=v[0], publisher=v[1], url=v[2], source_type=v[3]) for k, v in S.items()])
    json.dump(DELIM, open(os.path.join(OUT, 'delimitation.json'), 'w'), indent=1, ensure_ascii=False)
    json.dump(PARTIES, open(os.path.join(OUT, 'parties.json'), 'w'), indent=1, ensure_ascii=False)
    used = {r['source_id'] for r in G + E + SOC + BYE + DELIM['positions']} | {DELIM['assembly']['source_id'], DELIM['lok_sabha']['source_id']}
    missing = used - set(S)
    assert not missing, missing
    print(len(G), 'commitments,', len(E), 'events,', len(SOC), 'indicators,', len(S), 'sources')


if __name__ == '__main__':
    main()
