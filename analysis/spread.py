import networkx as nx,math,json,csv,statistics as st,collections,itertools
d=json.load(open('repo/map.json'));edges=d['edges'];points=d['points']
print('edge directions',collections.Counter(a[3] for a in edges),'closures',collections.Counter(a[2] for a in edges))
print('zero lengths',sum(points[a]==points[b] for a,b,*_ in edges))
M={}
with open('logs/routes.csv','w') as f:
 w=csv.writer(f);w.writerow(['mask','start','target','astar','independent'])
 for mask in range(8):
  g=nx.DiGraph();g.add_nodes_from(range(len(points)))
  for a,b,c,k in edges:
   if c and mask&(1<<(c-1)): continue
   for x,y in ([(a,b)] if k==1 else [(b,a)] if k==-1 else [(a,b),(b,a)]):g.add_edge(x,y,w=math.dist(points[x],points[y]))
  if not mask:print('arcs, weak, strong, largest SCC',len(g.edges),nx.number_weakly_connected_components(g),nx.number_strongly_connected_components(g),len(max(nx.strongly_connected_components(g),key=len)))
  for m,a,b,z in json.load(open('paths.json')):
   if mask!=m:continue
   r=math.floor(nx.shortest_path_length(g,a,b,'w')+.5) if nx.has_path(g,a,b) else -1
   w.writerow([m,a,b,z,r]);assert r==z
   M[m,a,b]=r
print('unreachable',sum(v==-1 for v in M.values()))
units=[(1355,6,[0,1]),(753,16,[1,2]),(1850,4,[0,2])]
policies=['fcfs','greedy','joint','flat','wait4','distance2','noDistance']
data=[]
for row in csv.DictReader(open('repo/simulation.csv')):
 x=(int(row['seed'])*2654435761)%4294967296;row['seed']=x;mask={'open':0,'holkar':1,'two':3,'isolated':7}[row['scenario']]
 def pick(a):
  global x
  x=(1664525*x+1013904223)%2**32
  return a[x*len(a)//2**32]
 tasks=[(pick([660,453,992,504,908,639,99]),pick(range(3)),pick([2,3,4,5,6,7,10,12]),pick(range(3))) for i in range(8)]
 order=sorted(range(8),key=lambda i:(tasks[i][3],-i))
 opt={}
 for i,(b,need,size,p) in enumerate(tasks):
  opt[i]=sorted([(M[mask,a,b],u) for u,(a,c,skills) in enumerate(units) if need in skills and size<=c and M[mask,a,b]>=0])
 def greedy(seq):
  used=set();t=[]
  for i in seq:
   for dist,u in opt[i]:
    if u not in used:used.add(u);t.append((i,u,dist));break
  return t
 def value(t,policy):
  return sum((70 if policy=='flat' else [120,70,40][tasks[i][3]])+min(20,i*(4 if policy=='wait4' else 1))-min(30,dist/100*{'noDistance':0,'distance2':2}.get(policy,1)) for i,u,dist in t)
 def best(policy):
  states={0:(0,[])}
  for i in order:
   new=states.copy()
   for mask,(score,t) in states.items():
    for dist,u in opt[i]:
     if mask>>u&1:continue
     k=mask|1<<u; nxt=t+[(i,u,dist)];v=value(nxt,policy)
     if k not in new or new[k][0]<v:new[k]=(v,nxt)
   states=new
  return max(states.values(),key=lambda x:x[0])[1]
 for policy in policies:
  t=greedy(reversed(range(8))) if policy=='fcfs' else greedy(order) if policy=='greedy' else best(policy)
  r=dict(seed=row['seed'],scenario=row['scenario'],policy=policy,cases=len(t),critical=sum(tasks[i][3]==0 for i,u,d in t),metres=sum(d for i,u,d in t),baseScore=round(value(t,'joint'),2),pairs=' '.join(f'{i}-{u}' for i,u,d in sorted(t)))
  if False:
   for field,k in zip(['cases','critical','m','score'],['cases','critical','metres','baseScore']):assert abs(float(row[policy+'_'+field])-r[k])<.001
  data.append(r)
with open('logs/spread.csv','w') as f:
 w=csv.DictWriter(f,fieldnames=data[0]);w.writeheader();w.writerows(data)
for p in policies:
 v=[i for i in data if i['policy']==p];j=[i for i in data if i['policy']=='joint']
 print(p,*[round(st.mean(i[k] for i in v),4) for k in ['cases','critical','metres','baseScore']],sum(i['pairs']!=q['pairs'] for i,q in zip(v,j)))
print(next(group for n in range(0,len(data),7) if (group:=data[n:n+3])[0]['critical']>group[2]['critical']) if any(data[n]['critical']>data[n+2]['critical'] for n in range(0,len(data),7)) else 'no fcfs critical win')
