import re,os
def rd(f):
    W={};h=''
    for l in open(f):
        m=re.match(r'(\w+)\s+win%\s+([\d.]+)\s+±([\d.]+)',l)
        if m: W[m[1]]=(float(m[2]),float(m[3]))
        if ' matches ' in l and not h: h=l
    m=re.search(r'matches (\d+) avg sec ([\d.]+)',h); return W,int(m[1]),float(m[2])
N=dict(cobble='磊磊',flurry='颯颯',dewcap='菇菇',flick='閃閃',inkwell='墨丸',timber='狸匠',skid='企隊長',moonpip='玥玥',hemly='絲姨',rumble='犀霸')
duel,nd,td=rd('/tmp/w_duel.txt'); ffa,nf,tf=rd('/tmp/w_ffa.txt'); roy,nr,tr=rd('/tmp/w_roy.txt'); zone,nz,tz=rd('/tmp/w_zone.txt'); fl,nl,tl=rd('/tmp/w_flag.txt')
old={'cobble':53,'flurry':41,'dewcap':47,'flick':57,'inkwell':50,'timber':48,'skid':51,'moonpip':54,'hemly':48,'rumble':52}
oldr={'cobble':35,'flurry':18,'dewcap':31,'flick':11,'inkwell':5,'timber':23,'skid':33,'moonpip':3,'hemly':5,'rumble':8}
rows='\n'.join(f"| {N[k]} | {old[k]}% | {duel[k][0]:.0f}% | {ffa[k][0]:.0f}% | {zone[k][0]:.0f}% | {oldr[k]}% | {roy[k][0]:.0f}% |" for k in N)
t=f"""# 平衡紀錄

數字來自電腦對電腦的大量對戰（電腦難度 2，道具開啟）。它能抓出明顯太強或太弱的角色，但不能代表真人的手感，真人試玩的意見優先。

## 2026-12-24：第四版

這次改動：菇菇增加傷害手段、颯颯降低傷害、磊磊的盾牌改成全方位反彈、企隊長的必殺更快更大；星核圈放大；大逃殺礦石改成限量；新增三張大場景。

| 角色 | 決鬥（改動前） | 決鬥（現在） | 四人亂鬥 | 星核爭奪 | 大逃殺（改動前） | 大逃殺（現在） |
| --- | --- | --- | --- | --- | --- | --- |
{rows}

- 完全平均時，決鬥和星核是 50%，四人亂鬥是 25%，大逃殺是 17%。
- 場數：決鬥 {nd}、亂鬥 {nf}、星核 {nz}、大逃殺 {nr}。誤差大約是決鬥正負 8、亂鬥正負 12、星核正負 19、大逃殺正負 15 個百分點，小幅差距不用追。
- 一場平均時間：決鬥一回合 {td:.0f} 秒、星核 {tz:.0f} 秒、大逃殺 {tr:.0f} 秒、搶旗 {tl:.0f} 秒。
- 感染模式：200 場裡感染者贏 51%。躺著會被打中之後，感染者一度贏到 65%，所以倖存者的加成和回血調高了。這個模式對 `SF.INF` 的 `sh`、`sd` 很敏感，一次只動一點。

## 怎麼判斷要不要調

1. 先看真人的感覺，再看數字。
2. 決鬥勝率在 40% 到 60% 之間算正常。
3. 調的時候先動 `SF.POW`，只有多人模式有問題才動 `SF.MULTI`。
4. 特色不能被調掉：例如颯颯太弱時，加機動或擊退，不要加傷害。
"""
open('/mnt/project-files/breakisle/design/balance.md','w').write(t); print(t[600:2200])
