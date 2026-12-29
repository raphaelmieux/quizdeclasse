#!/usr/bin/env python3
"""Converte conteudo/*.txt em data/*.json e recusa questões incompletas.

Uso: python3 tools/montar.py [--parecidas]
--parecidas mostra os pares de perguntas que parecem iguais (só aviso).
O formato dos arquivos está explicado em docs/conteudo.md.
"""
import hashlib, json, pathlib, re, sys, unicodedata

RAIZ = pathlib.Path(__file__).resolve().parent.parent
CLASSES = [("amigo", ["amigo-1.txt", "amigo-2.txt", "amigo-3.txt"]),
           ("amigo-da-natureza", ["amigo-da-natureza.txt"]),
           ("companheiro", ["companheiro-1.txt", "companheiro-2.txt", "companheiro-3.txt"]),
           ("companheiro-de-excursionismo", ["companheiro-de-excursionismo.txt"]),
           ("pesquisador", ["pesquisador-1.txt", "pesquisador-2.txt", "pesquisador-3.txt"]),
           ("pesquisador-de-campo-e-bosque", ["pesquisador-de-campo-e-bosque.txt"]),
           ("pioneiro", ["pioneiro-1.txt", "pioneiro-2.txt", "pioneiro-3.txt"]),
    ("pioneiro-de-novas-fronteiras", ["pioneiro-de-novas-fronteiras.txt"]),
    ("excursionista", ["excursionista-1.txt", "excursionista-2.txt", "excursionista-3.txt"]),
    ("excursionista-na-mata", ["excursionista-na-mata.txt"]),
    ("guia", ["guia-1.txt", "guia-2.txt", "guia-3.txt"]),
    ("guia-de-exploracao", ["guia-de-exploracao.txt"])]
PAISAGENS = {"campo", "floresta", "deserto", "mar", "montanha", "praia", "noite", "cidade", "rio"}
LIMITE_NVI = 500
# os 66 livros, na ordem da Bíblia: sequência de livros não pode pular nenhum volume
BIBLIA = [b.replace("_", " ") for b in ("Gênesis Êxodo Levítico Números Deuteronômio Josué Juízes Rute 1_Samuel 2_Samuel 1_Reis 2_Reis 1_Crônicas 2_Crônicas Esdras "
          "Neemias Ester Jó Salmos Provérbios Eclesiastes Cânticos Isaías Jeremias Lamentações Ezequiel Daniel Oseias Joel Amós Obadias "
          "Jonas Miqueias Naum Habacuque Sofonias Ageu Zacarias Malaquias Mateus Marcos Lucas João Atos Romanos 1_Coríntios 2_Coríntios "
          "Gálatas Efésios Filipenses Colossenses 1_Tessalonicenses 2_Tessalonicenses 1_Timóteo 2_Timóteo Tito Filemom Hebreus Tiago "
          "1_Pedro 2_Pedro 1_João 2_João 3_João Judas Apocalipse").split()]
SEM_NUMERO = {b.lstrip("123 ") for b in BIBLIA}
assert len(BIBLIA) == 66
erros, versos_nvi = [], set()
palavras_nvi = palavras_total = 0


def campos(s, sep="::"):
    return [c.strip() for c in s.split(sep)]


def contar_versos(ref):
    livro, _, faixa = ref.partition(":")
    a, _, b = re.sub(r"[^\d–-]", "", faixa).replace("-", "–").partition("–")
    for v in range(int(a), int(b or a) + 1):
        versos_nvi.add(f"{livro}:{v}")


def questao(linha, onde, lic):
    tipo_ch, resto = linha.split(" ", 1)
    nivel, resto = resto.split(" ", 1)
    c = campos(resto)
    falha = lambda m: erros.append(f"{onde}: {m}: {resto[:70]}")
    guardado = re.search(r"\s*\{id:(\w{6})\}", c[0])  # pergunta reescrita que mantém o progresso de quem já respondeu
    if guardado: c[0] = c[0].replace(guardado[0], "")
    tipo = {"?": "mc", "V": "vf", "O": "ord", "P": "par", "Q": "pistas"}[tipo_ch]
    q = {"id": f"{lic['id']}-{hashlib.sha1((tipo + c[0] + (c[1] if tipo in ('ord','par','pistas') else '')).encode()).hexdigest()[:6]}",
         "tipo": tipo, "nivel": int(nivel), "p": c[0]}
    if guardado: q["id"] = f"{lic['id']}-{guardado[1]}"
    if tipo == "ord" and re.fullmatch(r"Coloque (a história |os fatos |o projeto )?em ordem\.", c[0]): falha("diga o assunto da ordem")
    if tipo == "pistas":
        q["pistas"] = campos(c.pop(1), " / ")
        if len(q["pistas"]) < 2: falha("poucas pistas")
    if len(c) < 3 or not c[2]:
        falha("sem explicação")
        return None
    if tipo in ("mc", "pistas"):
        ops = campos(c[1], "|")
        q["certa"], q["erradas"] = ops[0], ops[1:]
        if len(ops) != 4: falha(f"{len(ops)} alternativas (são 4)")
        if len({o.lower() for o in ops}) != len(ops): falha("alternativa repetida")
        maior = max(map(len, ops[1:]), default=0)
        if len(ops[0]) > 18 and len(ops[0]) > 1.45 * maior or len(ops[0]) > 1.6 * maior and len(ops[0]) - maior >= 10: falha("a certa é bem mais comprida que as outras: o tamanho entrega a resposta")
    elif tipo == "vf":
        if c[1] not in ("V", "F"): falha("gabarito deve ser V ou F")
        q["certa"] = c[1] == "V"
    elif tipo == "ord":
        q["itens"] = campos(c[1], ">")
        if not 3 <= len(q["itens"]) <= 6 or len(set(q["itens"])) != len(q["itens"]): falha("sequência inválida")
        n = len(q["itens"])
        if all(i.lstrip("123 ") in SEM_NUMERO for i in q["itens"]) and q["itens"] not in [BIBLIA[k:k + n] for k in range(67 - n)]: falha("a sequência pula ou troca livros da Bíblia")
    elif tipo == "par":
        q["pares"] = [campos(x, "=") for x in campos(c[1], "|")]
        if not 3 <= len(q["pares"]) <= 5 or any(len(x) != 2 for x in q["pares"]): falha("pares inválidos")
        elif len({x[1] for x in q["pares"]}) != len(q["pares"]): falha("par ambíguo")
    q["exp"] = c[2]
    fonte = c[3] if len(c) > 3 else lic["fonte"]
    if "{NVI}" in fonte:
        fonte = fonte.replace("{NVI}", "").strip()
        q["nvi"] = 1
        contar_versos(fonte)
    q["fonte"] = fonte
    if not fonte: falha("sem fonte")
    if q["nivel"] not in (1, 2, 3): falha("nível inválido")
    return q


def ler_contexto():
    """conteudo/contexto.txt: de que trata cada lição e a apresentação dos livros."""
    obras, licoes = {}, {}
    for n, linha in enumerate((RAIZ / "conteudo" / "contexto.txt").read_text("utf8").splitlines(), 1):
        linha = linha.strip()
        if not linha or linha.startswith("#"): continue
        c = campos(linha, "|")
        if linha.startswith("OBRA "): obras[c[0][5:]] = c[1]; continue
        if c[0] in licoes: erros.append(f"contexto.txt:{n}: {c[0]} repetido")
        if len(c[1]) > 70: erros.append(f"contexto.txt:{n}: assunto comprido demais ({len(c[1])})")
        abre = c[2] if len(c) > 2 else ""
        if abre.startswith("@"):
            chave, _, parte = abre[1:].partition(" ")
            if chave not in obras: erros.append(f"contexto.txt:{n}: obra {chave} não existe"); continue
            abre = f"{obras[chave]} {parte}".strip()
        licoes[c[0]] = (c[1], abre)
    return licoes


CONTEXTO = ler_contexto()
usados = set()


def simples(t):
    return unicodedata.normalize("NFD", t.lower()).encode("ascii", "ignore").decode()


def contextualizar(lic):
    if lic["id"] not in CONTEXTO:
        erros.append(f"{lic['id']}: falta o assunto em contexto.txt"); return
    usados.add(lic["id"])
    lic["ctx"], abre = CONTEXTO[lic["id"]]
    if abre: lic["abre"] = abre
    for q in lic["questoes"]:  # o assunto fica acima da pergunta: não pode entregar a resposta
        if q["tipo"] != "mc": continue
        pal = [w for w in re.findall(r"\w+", simples(q["certa"])) if len(w) > 3 or w.isdigit()]
        if pal and all(re.search(rf"\b{w}\b", simples(lic["ctx"])) for w in pal) and not all(w in simples(q["p"]) for w in pal):
            erros.append(f"{q['id']}: o assunto “{lic['ctx']}” entrega a resposta “{q['certa']}”")


def montar(cid, arquivos):
    global palavras_nvi, palavras_total
    classe, ids = None, set()
    trecho = lic = None
    for arq in arquivos:
        for n, linha in enumerate((RAIZ / "conteudo" / arq).read_text("utf8").splitlines(), 1):
            linha, onde = linha.strip(), f"{arq}:{n}"
            if not linha or linha.startswith("#"): continue
            palavras_total += len(linha.split())
            chave, _, resto = linha.partition(" ")
            if chave == "CLASSE":
                i, nome, sub = campos(resto, "|")
                classe = {"id": i, "nome": nome, "sub": sub, "trechos": []}
            elif chave == "T":
                i, nome, pais, dist, icone = campos(resto, "|")
                if pais not in PAISAGENS: erros.append(f"{onde}: paisagem {pais}")
                trecho = {"id": i, "nome": nome, "paisagem": pais, "distintivo": dist, "icone": icone, "licoes": []}
                classe["trechos"].append(trecho)
            elif chave == "L":
                i, nome, req, fonte = campos(resto, "|")
                lic = {"id": i, "nome": nome, "req": req, "fonte": fonte, "aula": [], "questoes": []}
                if i in ids: erros.append(f"{onde}: lição repetida {i}")
                ids.add(i)
                trecho["licoes"].append(lic)
            elif chave == "SEG":
                lic["seg"] = 1
            elif chave == "A":
                t, x = campos(resto)
                lic["aula"].append({"t": t, "x": x})
            elif chave == "N":
                t, x = campos(resto)
                contar_versos(t)
                palavras_nvi += len(x.split())
                lic["aula"].append({"t": t, "x": x, "nvi": 1})
            elif chave in "?VOPQ":
                q = questao(linha, onde, lic)
                if q:
                    if q["id"] in ids: erros.append(f"{onde}: questão repetida")
                    ids.add(q["id"])
                    lic["questoes"].append(q)
            else:
                erros.append(f"{onde}: linha não entendida: {linha[:60]}")
    for t in classe["trechos"]:
        livres = 0
        for l in t["licoes"]:
            contextualizar(l)
            if len(l["questoes"]) < 5 or len(l["aula"]) < 2: erros.append(f"{l['id']}: lição curta demais")
            livres += 0 if l.get("seg") else len(l["questoes"])
        if livres < 12: erros.append(f"{t['id']}: poucas questões para o desafio do relógio")
    return classe


COMUNS = set("a o as os de da do das dos e em no na nos nas um uma que qual quais para por com se como quem foi sua seu "
             "ele ela isso segundo complete ligue cada coloque ordem livro caderno voce".split())


def repetidas(classes):
    """Recusa enunciados iguais em qualquer classe e devolve os pares parecidos."""
    vistos, lista, pares = {}, [], []
    for c in classes:
        for t in c["trechos"]:
            for l in t["licoes"]:
                for q in l["questoes"]:
                    texto = " ".join(re.findall(r"\w+", simples(q["p"] + " " + " ".join(q.get("pistas", [])))))
                    if texto in vistos: erros.append(f"{q['id']}: mesma pergunta de {vistos[texto]}: {q['p'][:70]}")
                    vistos.setdefault(texto, q["id"])
                    if q["tipo"] == "mc":
                        lista.append((q, {w[:6] for w in texto.split()} - COMUNS, {w[:6] for w in re.findall(r"\w+", simples(q["certa"]))} - COMUNS))
    for i, (a, pa, ra) in enumerate(lista):
        for b, pb, rb in lista[i + 1:]:  # parecida: enunciado quase igual, ou meio igual com a mesma resposta
            comum = len(pa & pb)
            if comum < 2: continue
            igual = comum / len(pa | pb)
            if igual >= .8 or (igual >= .5 and ra and rb and (ra <= rb or rb <= ra)): pares.append((a, b))
    return pares


prontas = [montar(*c) for c in CLASSES]
parecidas = repetidas(prontas)
for i in CONTEXTO.keys() - usados: erros.append(f"contexto.txt: {i} não é uma lição")
if len(versos_nvi) > LIMITE_NVI: erros.append(f"{len(versos_nvi)} versículos da NVI: passa do limite")
if palavras_nvi > palavras_total * .25: erros.append("citações da NVI passam de 25% do conteúdo")
if erros:
    print("\n".join(erros)); sys.exit(f"\n{len(erros)} problema(s). Nada foi gravado.")
(RAIZ / "data").mkdir(exist_ok=True)
for c in prontas:
    (RAIZ / "data" / f"{c['id']}.json").write_text(json.dumps(c, ensure_ascii=False, separators=(",", ":")), "utf8")
    qs = [q for t in c["trechos"] for l in t["licoes"] for q in l["questoes"]]
    print(f"{c['nome']}: {len(c['trechos'])} trechos, {sum(len(t['licoes']) for t in c['trechos'])} lições, {len(qs)} questões",
          {n: sum(q["nivel"] == n for q in qs) for n in (1, 2, 3)}, {t: sum(q["tipo"] == t for q in qs) for t in ("mc", "vf", "ord", "par", "pistas")})
print(f"NVI: {len(versos_nvi)} versículos de {LIMITE_NVI}; {palavras_nvi / palavras_total:.1%} do conteúdo")
if parecidas:
    print(f"Aviso: {len(parecidas)} par(es) de perguntas parecidas" + ("" if "--parecidas" in sys.argv else " (veja com --parecidas)"))
    if "--parecidas" in sys.argv:
        for a, b in parecidas: print(f"  {a['id']}: {a['p']} => {a['certa']}\n  {b['id']}: {b['p']} => {b['certa']}\n")
