# Gera dicionario/ a partir do JSONL do Wikcionario PT (kaikki.org/ptwiktionary/Português).
# Uso: python3 ferramentas/gerar_dicionario.py caminho/para/kaikki.org-dictionary-Português.jsonl
import json, unicodedata, re, os, collections, sys
AQUI=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(AQUI,'..','dicionario')
POS={'noun':'s.','verb':'v.','adj':'adj.','adv':'adv.','phrase':'loc.','abbrev':'abrev.','intj':'interj.','prefix':'pref.','suffix':'suf.','pron':'pron.','contraction':'contr.','num':'num.','prep':'prep.','conj':'conj.','symbol':'símb.','article':'art.','proverb':'prov.','name':'n.p.','character':'car.','interfix':'interf.','particle':'part.','root':'raiz'}
def norm(w):
    w=unicodedata.normalize('NFD',w.lower())
    return ''.join(c for c in w if unicodedata.category(c)!='Mn')
def pad(k):
    return (re.sub('[^a-z]','',k)+'____')
allk=collections.defaultdict(list)
def add(word,pos,gl):
    k=norm(word).strip()
    if not k: return
    allk[k].append([word,pos,gl])
for line in open(sys.argv[1] if len(sys.argv)>1 else 'pt.jsonl'):
    d=json.loads(line)
    gl=[]
    for s in d.get('senses',[]):
        for g in s.get('glosses',[]):
            g=re.sub(r'\s+',' ',g).strip()
            if g and g not in gl: gl.append(g[:500])
    if not gl: continue
    add(d['word'],POS.get(d.get('pos'),d.get('pos') or ''),gl[:10])
# suplemento editorial (formas/sentidos ausentes no Wikcionário)
sup=json.load(open(os.path.join(AQUI,'..','dicionario-suplemento.json')))
for e in sup:
    add(e['palavra'],e['classe'],[g+' [suplemento Tintim]' for g in e['definicoes']])
LIM=350000
data={}
def split(keys,L):
    groups=collections.defaultdict(list)
    for k in keys: groups[pad(k)[:L]].append(k)
    for p,ks in groups.items():
        size=sum(len(json.dumps(allk[k],ensure_ascii=False))+len(k)+4 for k in ks)
        if size>LIM and L<6 and not p.endswith('_'): split(ks,L+1)
        else: data[p]={k:allk[k] for k in ks}
split(list(allk),2)
tot=0;n=0
for f in os.listdir(OUT):
    if f.endswith('.json'): os.remove(os.path.join(OUT,f))
idx={}
for sh,dd in data.items():
    obj={k:v for k,v in sorted(dd.items())}
    s=json.dumps(obj,ensure_ascii=False,separators=(',',':'))
    open(f'{OUT}/{sh}.json','w').write(s)
    tot+=len(s.encode()); n+=len(obj); idx[sh]=len(obj)
json.dump({'fonte':'Wikcionário em português (pt.wiktionary.org), extraído por wiktextract/kaikki.org','licenca':'CC BY-SA 4.0','verbetes':n,'arquivos':sorted(idx)},open(f'{OUT}/_indice.json','w'),ensure_ascii=False)
print('keys',n,'files',len(idx),'MB',tot/1e6, 'max', max((os.path.getsize(f'{OUT}/{s}.json'),s) for s in idx))
