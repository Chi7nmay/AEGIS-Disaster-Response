"""Read-only summary of algorithm comparisons. No study participants."""
import csv, statistics
with open("simulation.csv") as f:
    rows=list(csv.DictReader(f))
assert len(rows)==400 and len({(r['scenario'],r['seed']) for r in rows})==400
for field in ['score','cases','critical','m']:
    a,b=([float(r[k+'_'+field]) for r in rows] for k in ('greedy','joint'))
    delta=[j-g for g,j in zip(a,b)]
    print(field,'greedy',statistics.mean(a),'joint',statistics.mean(b),
          'higher',sum(d>0 for d in delta),'lower',sum(d<0 for d in delta),
          'range',min(delta),max(delta))
