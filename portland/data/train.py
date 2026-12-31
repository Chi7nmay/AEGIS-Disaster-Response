"""Run from the project root. Use --refresh to rebuild the USGS snapshot."""
import csv, datetime as dt, json, sys, urllib.request
import numpy as np
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, precision_score, recall_score

url = 'https://api.waterdata.usgs.gov/ogcapi/v0/collections/daily/items?f=json&monitoring_location_id=USGS-14211720&parameter_code=00060&limit=50000&datetime=1990-01-01/2025-12-31'
file = 'data/portland-flow.csv'
if '--refresh' in sys.argv:
    with urllib.request.urlopen(url, timeout=60) as response:
        raw = json.load(response)
    series = sorted((p['time'],p['value'],'|'.join(p['qualifier'] or []))
                    for item in raw['features'] for p in [item['properties']]
                    if p['approval_status']=='Approved' and p['statistic_id']=='00003'
                    and p['unit_of_measure']=='ft^3/s' and p['value'] is not None)
    assert len(series)==13149 and len(set(s[0] for s in series))==len(series)
    with open(file,'w',newline='') as out:
        csv.writer(out,lineterminator='\n').writerows([['date','cfs','qualifiers'],*series])
with open(file) as f:
    data = {dt.date.fromisoformat(r['date']):float(r['cfs']) for r in csv.DictReader(f)}
days = sorted(data)[4:]
X = np.array([[data[d-dt.timedelta(days=i)] for i in range(1,5)] for d in days])
y = np.array([data[d] for d in days])
years = np.array([d.year for d in days])
train = (years>=1997)&(years<2018)
test = years>=2018
model = Ridge(alpha=1.).fit(X[train],y[train])
threshold = int(np.percentile(y[train],95))
pred = model.predict(X)
def score(a):
    high = y[test]>=threshold
    forecast = a[test]>=threshold
    return dict(mae=round(mean_absolute_error(y[test],a[test])),precision=round(100*precision_score(high,forecast),1),
                recall=round(100*recall_score(high,forecast),1),missed=int(sum(high&~forecast)),falseAlerts=int(sum(~high&forecast)))
report = dict(source=url,weights=model.coef_.tolist(),bias=float(model.intercept_),threshold=threshold,
              train=int(train.sum()),test=int(test.sum()),model=score(pred),persistence=score(X[:,0]))
print(report)
report['cases'] = []
for date in ['1996-02-09','2024-01-29','2023-08-01','2018-04-10']:
    i=days.index(dt.date.fromisoformat(date))
    report['cases'].append(dict(date=date,lags=X[i].tolist(),actual=y[i]))
with open('flow.json','w') as f:
    json.dump(report,f,indent=2)
