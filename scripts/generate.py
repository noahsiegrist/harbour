"""Generate original 6x6 puzzles; exhaustively prove each has one solution."""
import random, itertools, json
random.seed(204)
N=6
fleet=[3,2,1,1]
def valid(cells):
    remaining=set(cells); sizes=[]
    while remaining:
        part={remaining.pop()}; todo=list(part)
        while todo:
            r,c=todo.pop()
            for p in [(r-1,c),(r+1,c),(r,c-1),(r,c+1)]:
                if p in remaining: remaining.remove(p);part.add(p);todo.append(p)
        if len({r for r,c in part})>1 and len({c for r,c in part})>1:return False
        for r,c in part:
            if any((r+dr,c+dc) in cells-part for dr in [-1,0,1] for dc in [-1,0,1]):return False
        sizes.append(len(part))
    return sorted(sizes)==sorted(fleet)
def create():
    while True:
        cells=set()
        for size in fleet:
            for attempt in range(100):
                r,c=random.randrange(N),random.randrange(N);dr,dc=random.choice([(1,0),(0,1)])
                ship={(r+dr*i,c+dc*i) for i in range(size)}
                if any(r>=N or c>=N for r,c in ship):continue
                if any((r+dr,c+dc) in cells for r,c in ship for dr in [-1,0,1] for dc in [-1,0,1]):continue
                cells |= ship;break
            else:break
        if len(cells)==sum(fleet):return cells
levels=[]
for idx in range(12):
    cells=create();rows=[sum(r==i for r,c in cells) for i in range(N)];cols=[sum(c==i for r,c in cells) for i in range(N)]
    solutions=[]
    def search(r, chosen, counts):
        if r==N:
            if counts==cols and valid(chosen):solutions.append(chosen)
            return
        for cs in itertools.combinations(range(N),rows[r]):
            new=counts.copy()
            for c in cs:new[c]+=1
            if any(new[c]>cols[c] or new[c]+N-r-1<cols[c] for c in range(N)):continue
            if any((r-1,c+d) in chosen for c in cs for d in [-1,1]):continue
            search(r+1,chosen|{(r,c) for c in cs},new)
    search(0,set(),[0]*N)
    clues={}
    while len(solutions)>1:
        candidates=[(r,c) for r in range(N) for c in range(N) if r*N+c not in clues]
        p=min(candidates,key=lambda p:sum((p in s)==(p in cells) for s in solutions))
        clues[p[0]*N+p[1]]=1 if p in cells else 2
        solutions=[s for s in solutions if (p in s)==(p in cells)]
    if not clues:
        r,c=random.choice(sorted(cells));clues[r*N+c]=1
    levels.append(dict(id=f'harbour-{idx+1:03}',title=['First light','Quiet waters','The breakwater','Hidden cove','Low tide','Island hopping','The lighthouse','Salt & sea','Far horizon','Moonlit bay','Open water','Homeward bound'][idx],size=N,fleet=fleet,rows=rows,cols=cols,clues=clues,solution=[1 if (r,c) in cells else 2 for r in range(N) for c in range(N)]))
    print(f'Level {idx+1}: unique solution, {len(clues)} fixed clues')
open('dist/levels.json','w').write(json.dumps(levels,indent=2)+'\n')
