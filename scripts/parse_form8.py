"""Parse ECI '8 - Constituency Data Summary' (2023) into data/polling_2023.csv."""
import re, csv, os, subprocess
import pandas as pd
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
txt = subprocess.run(['pdftotext', '-layout', os.path.join(ROOT, 'raw', 'eci_2023_constituency_summary.pdf'), '-'],
                     capture_output=True, text=True, check=True).stdout
blocks=re.split(r'(?=CONSTITUENCY : \d+-)',txt)[1:]
def nums(s): return [int(x) for x in re.findall(r'(?<![\w.])\d+(?![\w.%])',s)]
rows=[]
for b in blocks:
    L=b.split('\n')
    m=re.match(r'CONSTITUENCY : (\d+)- (.+?) \((\w+)\)',L[0]); r={'ac':int(m[1]),'constituency_eci':m[2].strip(),'reservation':m[3]}
    def find(pat,start=0):
        for i in range(start,len(L)):
            if re.search(pat,L[i]): return i
        raise KeyError(pat+' in '+L[0])
    def grab(pat,start=0,need=1,strip=None):
        i=find(pat,start)
        for x in (i,i+1,i-1):
            s=L[x]; s=re.sub(strip,'',s) if strip else s
            s=re.sub(r'^\s*\d+\.\s?','',s)
            n=nums(s)
            if len(n)>=need: return i,n
        raise KeyError(pat)
    def four(pat,prefix,start=0):
        i,n=grab(pat,start,4)
        for k,v in zip(['men','women','tg','total'],n[-4:]): r[f'{prefix}_{k}']=v
        return i
    for pat,p in [(r'NOMINATION FILED','nom_filed'),(r'NOMINATION REJECTED','nom_rejected'),(r'3\. WITHDRAWN','withdrawn'),(r'4\. CONTESTED','contested'),(r'FORFEITED DEPOSIT','forfeited')]: four(pat,p)
    ie=find(r'II\. ELECTORS'); four(r'GENERAL\(OTHER THAN','el_gen',ie); four(r'^2\. OVERSEAS','el_overseas',ie); four(r'^3\. SERVICE','el_service',ie); four(r'^4\. TOTAL','electors',ie)
    iv=find(r'III\. VOTERS'); four(r'GENERAL \(Other Than','voters_gen',iv)
    r['voters_postal']=grab(r'^4\. POSTAL',iv)[1][-1]; four(r'^5\. TOTAL','voters',iv)
    r['turnout_pct']=float(re.findall(r'\d+\.?\d*',L[find(r'POLLING PERCENTAGE')].split('PERCENTAGE')[1])[0])
    iV=find(r'IV\. VOTES')
    for key,pat in [('evm_votes',r'TOTAL VOTES POLLED ON EVM'),('evm_deducted',r'VOTES \+ VOTES REJECTED'),('evm_valid',r'TOTAL VALID VOTES POLLED ON EVM'),('postal_counted',r'POSTAL VOTES COUNTED'),('postal_deducted',r'POSTAL VOTES DEDUCTED'),('postal_valid',r'VALID POSTAL VOTES'),('total_valid',r'TOTAL VALID VOTES POLLED\s+\d|7\. TOTAL VALID'),('nota',r"9\. VOTES POLLED FOR 'NOTA'"),('tendered',r'TENDERED VOTES')]:
        i=find(pat,iV); s=L[i].split(')')[-1] if key in ('postal_deducted','nota') else L[i]
        s=re.sub(r'^\s*\d+\.\s?','',s); n=nums(s)
        if not n: n=nums(L[i+1]) or nums(L[i-1])
        r[key]=n[-1]
    i,n=grab(r'^NUMBER\s',find(r'V\. POLLING STATIONS'),2); r['polling_stations'],r['avg_electors_per_ps']=n[0],n[-1]
    j=find(r'^WINNER'); k=find(r'^RUNNER-UP'); g=find(r'^MARGIN')
    def v(i): 
        for x in (i,i+1,i-1):
            n=nums(L[x])
            if n: return n[-1]
    r['winner_votes']=v(j); r['runner_votes']=v(k); r['margin']=nums(L[g])[0]
    mp=re.search(r'\(\s*([\d.]+)\s*%',' '.join(L[g-1:g+2])); r['margin_pct_eci']=float(mp[1])
    rows.append(r)
f = pd.DataFrame(rows)
assert len(f) == 119
m = pd.read_csv(os.path.join(ROOT, 'data', 'constituencies.csv'))[['ac', 'name']].merge(f, on='ac')
out = pd.DataFrame({'ac': m.ac, 'name': m.name,
 'electors_total': m.electors_total, 'electors_men': m.electors_men, 'electors_women': m.electors_women, 'electors_tg': m.electors_tg,
 'voters_total': m.voters_total, 'voters_men': m.voters_men, 'voters_women': m.voters_women, 'voters_tg': m.voters_tg,
 'voters_postal': m.voters_postal, 'polling_pct': m.turnout_pct,
 'turnout_men': (m.voters_men / m.electors_men * 100).round(2), 'turnout_women': (m.voters_women / m.electors_women * 100).round(2),
 'nota': m.nota, 'margin': m.margin, 'polling_stations': m.polling_stations, 'avg_electors_per_ps': m.avg_electors_per_ps,
 'nom_filed': m.nom_filed_total, 'nom_rejected': m.nom_rejected_total, 'withdrawn': m.withdrawn_total,
 'contested': m.contested_total, 'contested_women': m.contested_women, 'forfeited': m.forfeited_total, 'tendered': m.tendered})
out.to_csv(os.path.join(ROOT, 'data', 'polling_2023.csv'), index=False)
