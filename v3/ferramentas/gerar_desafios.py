#!/usr/bin/env python3
"""Gera v3/desafios.json a partir do desafios.json da v1 + leques, trechos e pistas curados à mão.

Leque = opções falsas (mesma terminação em rima e MESMO número de letras da
resposta, sem contar acento/hífen). O jogo junta a resposta certa na hora.
As definições curtas vêm do dicionário (Wikcionário via kaikki.org).
Uso: python3 v3/ferramentas/gerar_desafios.py  (a partir da raiz do repositório)
"""
import json, re, unicodedata, sys, os

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

def norm(s): return ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn').lower()
def letras(s): return re.sub('[^a-z]', '', norm(s))

# leques por desafio: chave = palavra como está na frase (palavras repetidas
# compartilham o leque); 'trechos' = parte da descrição ligada a cada palavra
# plena, na ordem em que aparecem na frase.
CURADORIA = {
  1: {
    'leques': {
      'tugúrio': ['espúrio', 'telúrio', 'injúrio', 'apiário'],
      'murmúrio': ['perjúrio', 'saltério', 'martírio', 'mistério'],
      'Mercúrio': ['perjúrio', 'cinábrio', 'arbítrio', 'calvário'],
      'augúrio': ['espúrio', 'delírio', 'lunário', 'império'],
    },
    'trechos': ['habitação rústica e pobre', 'som abafado e de baixo volume como um cochicho de várias pessoas juntas', 'um deus romano', 'uma previsão do futuro'],
  },
  2: {
    'leques': {
      'estultícia': ['inimicícia', 'espurcícia', 'pastorícia', 'insolência'],
      'pudicícia': ['imperícia', 'icterícia', 'imundícia', 'adultícia'],
      'malícia': ['astúcia', 'argúcia', 'perícia', 'sevícia'],
      'sub-reptícia': ['alimentícia', 'obstetrícia', 'providência', 'dissonância'],
    },
    'trechos': ['estupidez', 'pudor', 'astúcia maldosa', 'dissimulada e oculta'],
  },
  3: {
    'leques': {
      'rapadura': ['armadura', 'levedura', 'assadura', 'cozedura'],
      'cura': ['dura', 'jura', 'lura', 'oura'],
      'ditadura': ['brandura', 'andadura', 'matadura', 'picadura'],
    },
    'trechos': ['O doce', 'restaura a saúde', 'padre', 'período político repressivo'],
  },
  4: {
    'leques': {
      'mundo': ['fundo', 'lindo', 'pando', 'dondo'],
      'facundo': ['jucundo', 'jocundo', 'fecundo', 'rotundo'],
      'meditabundo': ['nauseabundo', 'despiciendo', 'contrabando', 'contrafundo'],
    },
    'trechos': ['terra que habitamos', 'aquele cuja fala é farta e fácil', 'anda absorto em pensamentos'],
  },
  5: {
    'leques': {
      'rapaz': ['cabaz', 'arcaz', 'knyaz', 'capaz'],
      'loquaz': ['mordaz', 'mendaz', 'sequaz', 'eficaz'],
      'falaz': ['veraz', 'salaz', 'minaz', 'tenaz'],
      'sagaz': ['vivaz', 'audaz', 'voraz', 'fugaz'],
    },
    'trechos': ['moço', 'não poupa palavras', 'enganador', 'perspicácia viva'],
  },
  6: {
    'leques': {
      'preito': ['pleito', 'fieito', 'treito', 'súdito'],
      'eleito': ['aceito', 'afeito', 'efeito', 'perito'],
      'suspeito': ['proveito', 'malfeito', 'estreito', 'trejeito'],
    },
    'trechos': ['homenagem devida', 'àquele que a urna consagrou', 'inspira desconfiança'],
  },
  7: {
    'leques': {
      'escrito': ['inédito', 'crédito', 'maldito', 'detrito'],
      'inaudito': ['insólito', 'infinito', 'descrito', 'expedito'],
      'erudito': ['emérito', 'acólito', 'ínclito', 'precito'],
      'proscrito': ['conscrito', 'prescrito', 'sânscrito', 'interdito'],
    },
    'trechos': ['texto', 'jamais ouvido', 'sábio', 'foi desterrado'],
  },
  8: {
    'leques': {
      'recanto': ['recinto', 'jacinto', 'relento', 'talento'],
      'quebranto': ['esperanto', 'celacanto', 'desalento', 'labirinto'],
      'espanto': ['encanto', 'amianto', 'lamento', 'momento'],
      'santo': ['canto', 'manto', 'tanto', 'banto'],
    },
    'trechos': ['lugar recolhido', 'mal que se atribui ao mau-olhado', 'assombro', 'homem de vida santa'],
  },
  9: {
    'leques': {
      'universo': ['discurso', 'percurso', 'perverso', 'submerso'],
      'verso': ['terso', 'torso', 'dorso', 'curso'],
      'converso': ['disperso', 'concurso', 'perverso', 'submerso'],
      'adverso': ['inverso', 'diverso', 'obverso', 'anverso'],
    },
    'trechos': ['conjunto de tudo o que existe', 'linha de poema', 'aquele que mudou de crença', 'hostil'],
  },
  10: {
    'leques': {
      'voto': ['moto', 'roto', 'coto', 'loto'],
      'devoto': ['arroto', 'esgoto', 'laroto', 'cajoto'],
      'ignoto': ['maroto', 'zigoto', 'mocotó', 'garoto'],
      'remoto': ['piloto', 'gaioto', 'cafoto', 'ceroto'],
    },
    'trechos': ['promessa feita à divindade', 'fiel', 'desconhecido', 'vem de muito longe'],
  },
}

# Definições ajustadas à mão quando a primeira acepção do dicionário é pobre
# ou enganosa (o resto vem do dicionário).
AJUSTES = {
  'momento': 'instante, espaço breve de tempo; ocasião',
  'calvário': 'monte onde Cristo foi crucificado; por extensão, sofrimento prolongado',
  'jura': '(verbo) faz juramento; (substantivo) juramento, promessa solene',
  'dura': '(verbo) persiste, perdura; (substantivo) duração',
  'injúrio': 'o mesmo que injurioso; ofensivo (forma antiga, usada por Filinto Elísio)',
  'descrito': 'contado ou representado em pormenores',
  'telúrio': 'elemento químico de símbolo Te, semimetal raro',
  'contrafundo': 'para baixo, rumo ao fundo',
  'ceroto': 'o mesmo que cerato: unguento à base de cera e óleo',
  'loto': 'o mesmo que lótus',
  'jacinto': 'planta bulbosa de flores perfumadas; também uma pedra preciosa',
  'celacanto': 'peixe arcaico de nadadeiras lobadas, tido como "fóssil vivo"',
  'esperanto': 'língua internacional criada por L. L. Zamenhof em 1887',
  'labirinto': 'construção de caminhos intrincados, feita para desorientar quem entra',
  'amianto': 'mineral fibroso e incombustível; asbesto',
  'sânscrito': 'língua clássica da Índia antiga, litúrgica do hinduísmo',
  'zigoto': 'célula que resulta da fusão dos gametas, origem de um novo ser',
  'levedura': 'fungo que provoca fermentação; fermento',
  'pastorícia': 'ofício de guardar e conduzir o gado',
  'icterícia': 'amarelidão da pele e dos olhos, sinal de doença do fígado',
  'saltério': 'antigo instrumento de cordas dedilhadas, parecido com a cítara',
  'argúcia': 'sutileza de raciocínio; agudeza de espírito',
  'contrabando': 'entrada ou saída ilegal de mercadorias de um país',
  'fundo': 'que tem profundidade; profundo',
  'picadura': 'picada, sobretudo de inseto; ferroada',
  'apiário': 'lugar onde se criam abelhas; colmeal',
  'lura': 'toca, cova (de coelho, por exemplo)',
}

# 1º degrau da dica: classe + origem/parentesco, sem dizer a palavra.
# Uma por palavra plena, na ordem da frase (as duas "cura" têm pistas diferentes).
PISTAS = {
  1: ['substantivo; do latim tugurium, de tegere, "cobrir"',
      'substantivo; parente de um verbo que imita o próprio som (mur-mur)',
      'nome próprio; também é planeta e metal líquido',
      'substantivo; dos áugures, sacerdotes romanos que liam o voo das aves'],
  2: ['substantivo; do latim stultitia, parente de "estulto"',
      'substantivo; do latim pudicitia, parente de "pudico"',
      'substantivo; "mal" + o sufixo -ícia',
      'adjetivo feminino, com hífen; do latim subrepticius, "tirado às escondidas"'],
  3: ['substantivo; de "rapar" (raspar) o tacho',
      'verbo na 3ª pessoa do singular; o que o médico faz (ou tenta fazer)',
      'substantivo; a mesma palavra do verbo, só que de batina',
      'substantivo; de "ditador", do latim dictator'],
  4: ['substantivo; do latim mundus',
      'adjetivo; do latim facundus, parente de "facúndia"',
      'adjetivo; "meditar" + o sufixo -bundo (como em moribundo)'],
  5: ['substantivo; do latim rapax, "que arrebata", "que rouba"',
      'adjetivo; do latim loquax, de loqui, "falar"',
      'adjetivo; do latim fallax, parente de "falácia"',
      'adjetivo; do latim sagax, "de faro apurado"'],
  6: ['substantivo; do latim placitum; aparece na expressão "render ..."',
      'particípio de "eleger", usado como substantivo',
      'adjetivo; do latim suspectus, parente de "suspeitar"'],
  7: ['substantivo; particípio de "escrever"',
      'adjetivo; in- + "audito" (ouvido, como em auditório)',
      'substantivo; do latim eruditus, "desbastado", "instruído"',
      'adjetivo; particípio de "proscrever"'],
  8: ['substantivo; re- + "canto" (o de esquina, não o de cantar)',
      'substantivo; parente de "quebrar"; coisa de benzedeira',
      'substantivo; parente de "espantar"',
      'substantivo; do latim sanctus'],
  9: ['substantivo; do latim universus, "tudo voltado para um só"',
      'substantivo; do latim versus, "volta" (a do arado no fim do sulco)',
      'substantivo; parente de "converter" e "conversão"',
      'adjetivo; parente de "adversário"'],
  10: ['substantivo; do latim votum, "promessa"',
       'substantivo; parente de "devoção"',
       'adjetivo; i- + gnotus, "conhecido"; parente de "ignorar"',
       'adjetivo; do latim remotus, "afastado"'],
}

# --- dicionário ---
indice = json.load(open(os.path.join(RAIZ, 'dicionario', '_indice.json')))
arquivos = set(indice['arquivos'])
_cache = {}
def verbetes(palavra):
    chave = norm(palavra)
    p = re.sub('[^a-z]', '', chave) + '____'
    for L in range(6, 1, -1):
        if p[:L] in arquivos:
            f = p[:L]; break
    else:
        return []
    if f not in _cache:
        _cache[f] = json.load(open(os.path.join(RAIZ, 'dicionario', f + '.json')))
    return _cache[f].get(chave, [])

FLEXAO = re.compile(r'^(primeira|segunda|terceira) pessoa|^plural de|^particípio|^gerúndio|^grafia|^variante')
def definicao(palavra, nivel=0):
    if nivel == 0 and AJUSTES.get(palavra): return AJUSTES[palavra]
    vs = [v for v in verbetes(palavra) if v[0] == palavra] or verbetes(palavra)
    for v in vs:
        for d in v[2]:
            d = re.sub(r'^\([^)]*\)\s*', '', d).strip()
            m = re.match(r'^(feminino|masculino) de [^:]+:\s*(.+)$', d)
            if m: d = m.group(2)
            elif re.match(r'^(feminino|masculino) de ([^\s:;,]+)\s*$', d) and nivel == 0:
                base = definicao(re.match(r'^\S+ de (\S+)', d).group(1), 1)
                if base: return base
                continue
            elif FLEXAO.search(d) or re.match(r'^(feminino|masculino) de ', d):
                continue
            if len(d) > 95:
                corte = max(d.rfind(';', 0, 95), d.rfind(',', 0, 95))
                d = d[:corte if corte > 40 else 92].rstrip(' ,;') + '…'
            return d[0].lower() + d[1:] if d else d
    return None

def plenas(frase):
    sem = re.sub(r'\[[^\]]*\]', ' ', frase)
    return re.findall(r"[A-Za-zÀ-ÖØ-öø-ÿ]+(?:-[A-Za-zÀ-ÖØ-öø-ÿ]+)*", sem)

def sufixo_comum(ps):
    ps = [letras(p) for p in ps]
    s = ps[0]
    for p in ps[1:]:
        while not p.endswith(s): s = s[1:]
    return s

dados = json.load(open(os.path.join(RAIZ, 'desafios.json')))
problemas = []
for d in dados['desafios']:
    cur = CURADORIA[d['id']]
    ws = plenas(d['frase'])
    respostas = {letras(w) for w in ws}
    if len(cur['trechos']) != len(ws): problemas.append(f"{d['id']}: trechos {len(cur['trechos'])} != {len(ws)}")
    for t in cur['trechos']:
        if t not in d['descricao']: problemas.append(f"{d['id']}: trecho não achado: {t}")
    defs = {}
    for w in ws:
        lq = cur['leques'].get(w)
        if not lq: problemas.append(f"{d['id']}: sem leque para {w}"); continue
        if not (2 <= len(lq) <= 4): problemas.append(f"{d['id']}/{w}: leque com {len(lq)} falsas")
        for x in lq:
            if len(letras(x)) != len(letras(w)): problemas.append(f"{d['id']}/{w}: {x} tem {len(letras(x))} letras, resposta {len(letras(w))}")
            if letras(x) in respostas: problemas.append(f"{d['id']}/{w}: {x} é resposta do próprio desafio")
            df = definicao(x)
            if not df: problemas.append(f"{d['id']}/{w}: {x} sem definição no dicionário")
            defs[x] = df
        if len(sufixo_comum(lq + [w])) < 2: problemas.append(f"{d['id']}/{w}: rima comum < 2 letras")
    pis = PISTAS[d['id']]
    if len(pis) != len(ws): problemas.append(f"{d['id']}: pistas {len(pis)} != {len(ws)}")
    for w, pi in zip(ws, pis):
        if norm(w) in norm(pi): problemas.append(f"{d['id']}: a pista de {w} entrega a palavra")
    d['pistas'] = pis
    d['leques'] = cur['leques']
    d['trechos'] = cur['trechos']
    d['verbetes'] = defs
    # terminação comum (rima-fantasma): no máximo 4 letras; no jogo, cada
    # palavra mostra no máximo (tamanho - 2) letras dela
    d['rima'] = sufixo_comum(ws)[-4:]
    if len(d['rima']) < 2: d['rima'] = ''

dados['_comoEditarV3'] = ("Versão 3: 'pistas' (1º degrau da dica, uma por palavra plena, na ordem da frase). Como na v2: cada desafio tem 'leques' (palavra da frase -> 2 a 4 opções falsas com a mesma "
    "terminação e o mesmo número de letras; o jogo junta a resposta), 'trechos' (parte da descrição de cada palavra "
    "plena, na ordem da frase), 'verbetes' (definições curtas das opções falsas, geradas do dicionário) e 'rima' "
    "(terminação comum, calculada). Gere com: python3 v3/ferramentas/gerar_desafios.py")
if problemas:
    print('\n'.join(problemas)); sys.exit(1)
json.dump(dados, open(os.path.join(RAIZ, 'v3', 'desafios.json'), 'w'), ensure_ascii=False, indent=1)
for d in dados['desafios']:
    print(d['id'], 'rima -' + d['rima'])
    for x, df in d['verbetes'].items(): print('   ', x, '=', df)
