"""Append reproducible expert ice boards; never rewrite a published board."""
import json, random
from collections import deque
from pathlib import Path
p = Path('dist/levels.json')
levels = json.loads(p.read_text())
rng = random.Random(20261208)
n = 6
titles = ['Falsche Fährte', 'Frostige Umwege', 'Im Eis gefangen', 'Der verborgene Weg', 'Polarnacht', 'Die letzte Kurve', 'Eisiger Irrgarten', 'Der lange Heimweg']
previous = [l for l in levels if l.get('challenge') and l['type']=='ice']
best_walls = set(previous[-1]['walls']) if previous else None
best_score = previous[-1]['minimumMoves'] if previous else 0
for index, target in enumerate([10, 12, 14, 15, 16, 17, 18, 19]):
    if any(l['id'] == f'ice-expert-{index+1}' for l in levels):
        continue
    for attempt in range(500000):
        if best_walls and rng.random() < .95:
            walls = set(best_walls)
            for _ in range(rng.choice([1,1,1,2,3])):
                cell = rng.randrange(n*n)
                walls.symmetric_difference_update({cell})
        else:
            walls = set(rng.sample(range(n*n), rng.randint(7, 13)))
        floor = set(range(n*n)) - walls
        edges = {}
        for pos in floor:
            stops = set()
            for dr, dc in [(-1,0),(0,1),(1,0),(0,-1)]:
                r,c = divmod(pos,n)
                while 0<=r+dr<n and 0<=c+dc<n and (r+dr)*n+c+dc not in walls:
                    r+=dr;c+=dc
                if r*n+c != pos: stops.add(r*n+c)
            edges[pos] = stops
        reverse = {v:set() for v in floor}
        for a, stops in edges.items():
            for b in stops: reverse[b].add(a)
        # Evaluate every goal and retain promising geometry for local mutations.
        candidate = None
        score = 0
        for goal in sorted(floor):
            distance = {goal:0}; queue=deque([goal])
            while queue:
                pos=queue.popleft()
                for prev in reverse[pos]:
                    if prev not in distance:
                        distance[prev]=distance[pos]+1;queue.append(prev)
            for start, length in sorted(distance.items(), key=lambda item:-item[1]):
                if length <= score: break
                seen={start};queue=deque([start])
                while queue:
                    for stop in edges[queue.popleft()]:
                        if stop not in seen: seen.add(stop);queue.append(stop)
                if not seen.issubset(distance): continue
                score=length
                if length==target: candidate=(start,goal)
                break
            if candidate: break
        if score >= best_score:
            best_score=score;best_walls=set(walls)
        if not candidate: continue
        start,goal=candidate
        board=[int(v==start) for v in range(n*n)]
        levels.append(dict(id=f'ice-expert-{index+1}', type='ice', collection='ice', challenge=True, order=index, size=n, title=titles[index], walls=sorted(walls), goal=goal, start=board, minimumMoves=target))
        p.write_text(json.dumps(levels,ensure_ascii=False,indent=2)+'\n')
        print(index+1,target,'moves; attempts',attempt,flush=True)
        break
    else: raise RuntimeError(f'No board at distance {target}')
p.write_text(json.dumps(levels,ensure_ascii=False,indent=2)+'\n')
