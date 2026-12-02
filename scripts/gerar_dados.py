# -*- coding: utf-8 -*-
"""
Gera data/dados.js para o Calendário de Marketing Pratagy 2027.

Fontes:
  1. Pratagy_Consolidado_Estrategico_Vendas_2027_com_Localidades_SP.xlsx (lida aqui)
  2. calendario-marketing-hoteleiro-2027-v2.pdf (Reprotel) — as páginas mensais são imagens,
     por isso as datas foram transcritas à mão nas listas PDF_* abaixo.

Uso:  python scripts/gerar_dados.py
Rode de novo sempre que a planilha for atualizada.
"""
import datetime as dt
import json
import pathlib
import re
import unicodedata

import openpyxl

ROOT = pathlib.Path(__file__).resolve().parent.parent
XLSX = ROOT / "Pratagy_Consolidado_Estrategico_Vendas_2027_com_Localidades_SP.xlsx"
OUT = ROOT / "data" / "dados.js"

PDF_SRC = "Calendário de Marketing Hoteleiro 2027 (Reprotel)"
XLSX_SRC = "Consolidado Estratégico de Vendas 2027"

MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"]


def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def iso(v):
    if isinstance(v, (dt.datetime, dt.date)):
        return v.strftime("%Y-%m-%d")
    return v


def rows(ws):
    return [list(r) for r in ws.iter_rows(values_only=True) if any(c is not None for c in r)]


# ---------------------------------------------------------------------------
# PDF (Reprotel) — transcrito das páginas mensais
# ---------------------------------------------------------------------------

# Campanhas: (nome, data do evento, fim do evento ou None, planejar, divulgar)
PDF_CAMPANHAS = [
    ("Carnaval 2027", "2027-02-06", "2027-02-10", "2026-11-20", "2026-12-22"),
    ("Dia Internacional da Mulher", "2027-03-08", None, "2026-12-23", "2027-01-22"),
    ("Dia do Consumidor", "2027-03-15", None, "2026-12-30", "2027-01-29"),
    ("Lollapalooza Brasil 2027", "2027-03-19", "2027-03-21", "2027-01-01", "2027-02-02"),
    ("Páscoa", "2027-03-28", None, "2027-01-08", "2027-02-09"),
    ("Tiradentes", "2027-04-21", None, "2027-02-05", "2027-03-05"),
    ("Dia do Trabalho", "2027-05-01", None, "2027-02-15", "2027-03-17"),
    ("Dia das Mães", "2027-05-09", None, "2027-02-23", "2027-03-25"),
    ("Corpus Christi", "2027-05-27", None, "2027-03-12", "2027-04-12"),
    ("Festas Juninas", "2027-06-01", "2027-06-30", "2027-03-18", "2027-04-17"),
    ("Dia dos Namorados", "2027-06-12", None, "2027-03-29", "2027-04-28"),
    ("Férias de Julho", "2027-07-01", "2027-07-31", "2027-04-16", "2027-05-17"),
    ("Dia dos Pais", "2027-08-08", None, "2027-05-25", "2027-06-24"),
    ("Independência do Brasil", "2027-09-07", None, "2027-06-21", "2027-07-21"),
    ("Dia do Cliente", "2027-09-15", None, "2027-07-02", "2027-08-01"),
    ("Dia das Crianças", "2027-10-12", None, "2027-07-26", "2027-08-25"),
    ("Finados", "2027-11-02", None, "2027-08-16", "2027-09-15"),
    ("Proclamação da República", "2027-11-15", None, "2027-08-30", "2027-09-29"),
    ("Dia da Consciência Negra", "2027-11-20", None, "2027-09-06", "2027-10-06"),
    ("Black Friday", "2027-11-26", None, "2027-09-10", "2027-10-12"),
    ("Natal", "2027-12-25", None, "2027-10-08", "2027-11-09"),
    ("Ano Novo 2028", "2027-12-31", None, "2027-10-15", "2027-11-16"),
    ("Férias de Verão 2028", "2027-12-21", None, "2027-10-15", "2027-11-16"),
    ("Carnaval 2028", "2028-02-26", "2028-03-01", "2027-12-10", None),
    ("Dia Internacional da Mulher 2028", "2028-03-08", None, "2027-12-24", None),
    ("Dia do Consumidor 2028", "2028-03-15", None, "2027-12-31", None),
]

# Datas comerciais, de conteúdo e celebrações (não feriados civis): (data, título, tipo)
# tipo: "conteudo" (Produza conteúdos), "celebracao", "pacote" (Períodos para pacotes)
PDF_DATAS = [
    ("2026-12-08", "Dia da Família", "pacote"),
    ("2026-12-24", "Véspera de Natal", "celebracao"),
    ("2026-12-31", "Véspera de Ano Novo", "celebracao"),
    ("2027-03-08", "Dia Internacional da Mulher", "celebracao"),
    ("2027-03-15", "Dia do Consumidor", "celebracao"),
    ("2027-03-27", "Sábado de Aleluia", "celebracao"),
    ("2027-03-28", "Páscoa", "celebracao"),
    ("2027-04-22", "Dia do Agente de Viagem", "conteudo"),
    ("2027-05-08", "Dia Nacional do Turismo", "conteudo"),
    ("2027-05-09", "Dia das Mães", "pacote"),
    ("2027-06-01", "Início das Festas Juninas", "pacote"),
    ("2027-06-05", "Dia Mundial do Meio Ambiente", "conteudo"),
    ("2027-06-12", "Dia dos Namorados", "pacote"),
    ("2027-06-13", "Dia do Turista", "conteudo"),
    ("2027-07-07", "Dia Mundial do Chocolate", "conteudo"),
    ("2027-07-10", "Dia da Pizza", "conteudo"),
    ("2027-07-20", "Dia do Amigo", "celebracao"),
    ("2027-08-08", "Dia dos Pais", "pacote"),
    ("2027-09-15", "Dia do Cliente", "celebracao"),
    ("2027-09-23", "Início da Primavera", "conteudo"),
    ("2027-09-27", "Dia Mundial do Turismo", "conteudo"),
    ("2027-10-31", "Halloween", "conteudo"),
    ("2027-11-09", "Dia do Hoteleiro", "conteudo"),
    ("2027-11-26", "Black Friday", "celebracao"),
    ("2027-11-29", "Cyber Monday", "celebracao"),
    ("2027-12-08", "Dia da Família", "pacote"),
    ("2027-12-21", "Início do Verão", "conteudo"),
    ("2027-12-24", "Véspera de Natal", "celebracao"),
    ("2027-12-31", "Véspera de Ano Novo", "celebracao"),
]

# Aniversários de capitais (página "Aniversário das principais cidades do Brasil")
PDF_CAPITAIS = [
    ("01-12", "Belém", "PA"), ("01-25", "São Paulo", "SP"), ("02-04", "Macapá", "AP"),
    ("03-01", "Rio de Janeiro", "RJ"), ("03-12", "Recife", "PE"), ("03-17", "Aracaju", "SE"),
    ("03-23", "Florianópolis", "SC"), ("03-26", "Porto Alegre", "RS"), ("03-29", "Salvador", "BA"),
    ("03-29", "Curitiba", "PR"), ("04-08", "Cuiabá", "MT"), ("04-13", "Fortaleza", "CE"),
    ("04-21", "Brasília", "DF"), ("05-20", "Palmas", "TO"), ("07-09", "Boa Vista", "RR"),
    ("08-05", "João Pessoa", "PB"), ("08-16", "Teresina", "PI"), ("08-26", "Campo Grande", "MS"),
    ("09-08", "São Luís", "MA"), ("09-08", "Vitória", "ES"), ("10-02", "Porto Velho", "RO"),
    ("10-24", "Goiânia", "GO"), ("10-24", "Manaus", "AM"), ("12-05", "Maceió", "AL"),
    ("12-12", "Belo Horizonte", "MG"), ("12-25", "Natal", "RN"), ("12-28", "Rio Branco", "AC"),
]
CAPITAIS_DEZ_2026 = {"12-05", "12-12", "12-25", "12-28"}

# Eventos do setor e grandes eventos: (início, fim, título, local)
PDF_EVENTOS = [
    ("2027-03-19", "2027-03-21", "Lollapalooza Brasil 2027", "São Paulo"),
    ("2027-06-24", "2027-07-25", "Copa do Mundo Feminina FIFA 2027", "8 cidades-sede"),
    ("2027-06-24", None, "Copa Feminina: abertura + 1º jogo do Brasil", "Rio de Janeiro"),
    ("2027-06-29", None, "Copa Feminina: 2º jogo do Brasil", "São Paulo"),
    ("2027-07-04", None, "Copa Feminina: 3º jogo do Brasil", "Brasília"),
    ("2027-07-10", None, "Copa Feminina: oitavas de final (10 a 13/07)", "Cidades-sede"),
    ("2027-07-16", None, "Copa Feminina: quartas de final (16 e 17/07)", "Cidades-sede"),
    ("2027-07-20", None, "Copa Feminina: semifinais (20 e 21/07)", "São Paulo e Rio de Janeiro"),
    ("2027-07-24", None, "Copa Feminina: disputa do 3º lugar", "São Paulo"),
    ("2027-07-25", None, "Copa Feminina: final", "Rio de Janeiro"),
    ("2027-09-14", "2027-09-17", "Equipotel e Conotel", "São Paulo"),
    ("2027-09-29", "2027-10-01", "ABAV Expo", ""),
]

# Textos "Fique de olho" de cada mês (resumidos do PDF)
PDF_FIQUE_DE_OLHO = {
    "2026-12": "As ações de marketing já estão em andamento: agora é hora de entregar. Alinhe comunicação, atendimento e operação para transformar alta ocupação em boas avaliações.",
    "2027-01": "Férias de verão e alta demanda. Carnaval, Páscoa e Lollapalooza já entram no radar: organize campanhas e conteúdos com antecedência.",
    "2027-02": "Carnaval é o protagonista do mês. Valorize o destino e o que o resort oferece, e fique de olho em Tiradentes, Dia do Trabalho e Dia das Mães.",
    "2027-03": "Dia da Mulher, Dia do Consumidor, Páscoa e Sexta-feira Santa movimentam públicos diferentes. Hora de preparar Tiradentes, Dia do Trabalho, Dia das Mães e Corpus Christi.",
    "2027-04": "Tiradentes abre o mês, mas o olhar já precisa estar em maio e nos meses de maior demanda: Férias de Julho, Festas Juninas, Corpus Christi e Namorados.",
    "2027-05": "Dia das Mães e Dia do Trabalho pedem ofertas e experiências. Para hotéis de lazer, é o momento de transformar as Férias de Julho em campanha.",
    "2027-06": "A temática junina vira experiência e programação especial. Atenção ao Dia dos Namorados e ao planejamento do Dia dos Pais.",
    "2027-07": "Férias escolares colocam o lazer em evidência: entregue experiências que gerem boas avaliações. Prepare Dia do Cliente, Independência e Dia das Crianças.",
    "2027-08": "Dia dos Pais é chance de aumentar diária e ticket médio com gastronomia e lazer. Prepare o terreno para Dia do Cliente, feriados de setembro e Dia das Crianças.",
    "2027-09": "O segundo semestre acelera: Dia do Cliente, Independência e primavera. Black Friday e os feriados de novembro já exigem planejamento.",
    "2027-10": "O fim do ano começa agora. Dia das Crianças movimenta o lazer e Halloween rende conteúdo e experiências temáticas.",
    "2027-11": "Mês do hoteleiro. Dia do Hoteleiro, Black Friday e os feriados movimentam o calendário enquanto Natal e Réveillon se aproximam.",
    "2027-12": "Hora de entregar a alta temporada: comunicação, atendimento e operação alinhados. E já planejar Carnaval, Dia da Mulher e Dia do Consumidor 2028.",
}


def build():
    wb = openpyxl.load_workbook(XLSX, data_only=True)
    events = []

    def add(**e):
        e.setdefault("src", XLSX_SRC)
        events.append(e)

    # --- Feriados 2027 (planilha) ------------------------------------------
    cap_keys = set()
    for md, city, uf in PDF_CAPITAIS:
        cap_keys.add((f"2027-{md}", slug(city)))

    fer = rows(wb["Feriados 2027"])
    for r in fer[3:]:
        data, _dia, abr, local, evento, classif, uso, fonte = (list(r) + [None] * 8)[:8]
        data = iso(data)
        if not data or not str(data).startswith("2027"):
            continue
        local = local or ""
        city = local.split("/")[0]
        # aniversário de capital já vem do PDF com camada própria
        if abr == "Municipal" and "aniversário" in (evento or "").lower() and (data, slug(city)) in cap_keys:
            continue
        if abr in ("Nacional", "Ponto facultativo"):
            cat = "nacional"
        elif "/SP" in local:
            cat = "sp"
        else:
            cat = "regional"
        uf = "BR" if local == "Brasil" else (local.split("/")[-1] if "/" in local else local)
        title = evento
        if cat == "sp":
            title = re.sub(r"\s+–\s+.*$", "", evento)  # "Padroeiro – Mococa/SP" -> "Padroeiro"
        add(date=data, cat=cat, title=title, place=city if city != "Brasil" else "",
            uf=uf, scope=abr, flag=classif, note=uso, fonte=fonte)

    # --- Aniversários de capitais (PDF) --------------------------------------
    for md, city, uf in PDF_CAPITAIS:
        add(date=f"2027-{md}", cat="capital", title=f"Aniversário de {city}", place=city, uf=uf,
            note="Conteúdo e oferta segmentada para moradores da capital.", src=PDF_SRC)
        if md in CAPITAIS_DEZ_2026:
            add(date=f"2026-{md}", cat="capital", title=f"Aniversário de {city}", place=city, uf=uf,
                note="Conteúdo e oferta segmentada para moradores da capital.", src=PDF_SRC)

    # --- Dezembro 2026 (feriados nacionais que antecedem o ano) -------------
    add(date="2026-12-25", cat="nacional", title="Natal", uf="BR", scope="Nacional",
        flag="Nacional", note="Alta temporada: proteger tarifa e garantir operação.", src=PDF_SRC)

    # --- Datas comerciais (PDF) ---------------------------------------------
    labels = {"conteudo": "Produza conteúdo", "celebracao": "Celebração", "pacote": "Período para pacote"}
    for d, t, k in PDF_DATAS:
        add(date=d, cat="comercial", title=t, kind=k, flag=labels[k], src=PDF_SRC)

    # --- Eventos (PDF) -------------------------------------------------------
    for d, end, t, place in PDF_EVENTOS:
        e = dict(date=d, cat="evento", title=t, place=place, src=PDF_SRC)
        if end:
            e["end"] = end
        add(**e)

    # --- Campanhas: planejar / divulgar (PDF) -------------------------------
    campaigns = []
    for name, d, end, plan, launch in PDF_CAMPANHAS:
        cid = slug(name)
        campaigns.append(dict(id=cid, name=name, date=d, end=end, plan=plan, launch=launch))
        if plan:
            add(date=plan, cat="planejar", title=f"Planejar {name}", campaign=cid, src=PDF_SRC)
        if launch:
            add(date=launch, cat="divulgar", title=f"Divulgar {name}", campaign=cid, src=PDF_SRC)

    # --- Comercial -----------------------------------------------------------
    mensal = rows(wb["Orçado x Vendido Mensal"])
    ocup = rows(wb["Resort - Ocupação"])
    plano = rows(wb["Plano de Ação 2027"])

    months = {}
    for r in mensal[3:]:
        if r[0] in MESES:
            i = MESES.index(r[0]) + 1
            months[f"2027-{i:02d}"] = dict(
                orcado=r[1], registrado=r[2], atingimento=r[3], gap=r[4], ocupacao=r[5], parqueOrcado=r[6])
    for r in ocup[3:]:
        if r[0] in MESES:
            k = f"2027-{MESES.index(r[0]) + 1:02d}"
            months[k].update(uhs=r[2], disponiveis=r[8], adultos=r[9], criancas=r[10], diaria=r[12])
    for r in plano[3:]:
        if r[0] in MESES:
            k = f"2027-{MESES.index(r[0]) + 1:02d}"
            months[k]["plano"] = dict(prioridade=r[1], resort=r[2], parque=r[3], canal=r[4],
                                      indicador=r[5], responsavel=r[6], prazo=r[7])
    continuo = next((r for r in plano if str(r[0]).startswith("Contínuo")), None)

    exec_rows = rows(wb["Painel Executivo"])
    resumo = {}
    for r in exec_rows[3:6]:
        resumo[slug(r[0])] = dict(nome=r[0], orcado=r[1], registrado=r[2], atingimento=r[3], gap=r[4], obs=r[5])
    leitura = [dict(tema=r[0], texto=r[1]) for r in exec_rows[7:] if r[0] and r[1]]

    voos = rows(wb["Voos Diretos MCZ"])
    # Seção C: recomendações por mercado
    mercados = []
    secC = next(i for i, r in enumerate(voos) if str(r[0]).startswith("C."))
    secD = next(i for i, r in enumerate(voos) if str(r[0]).startswith("D."))
    for r in voos[secC + 2:secD]:
        mercados.append(dict(prioridade=r[0], mercado=r[1], resort=r[2], parque=r[3], janela=r[4],
                             canal=r[5], indicador=r[6], responsavel=r[7], prazo=r[8], obs=r[9]))
    # Seção B: base de voos 2026 por origem
    secB = next(i for i, r in enumerate(voos) if str(r[0]).startswith("B."))
    base = {}
    for r in voos[secB + 2:secC]:
        cia, voo, hora, origem = r[0], r[1], iso(r[2]), r[3]
        if isinstance(hora, dt.time):
            hora = hora.strftime("%H:%M")
        base.setdefault(origem, []).append(dict(cia=cia, voo=voo, hora=hora))
    voos_base = [dict(origem=o, voos=v) for o, v in sorted(base.items(), key=lambda kv: -len(kv[1]))]

    parque = {}
    for r in rows(wb["Acqua Park - Vouchers"])[3:13]:
        if r[0] and r[1] is not None:
            parque[slug(r[0])] = dict(nome=r[0], valor=r[1], obs=r[2])

    events.sort(key=lambda e: (e["date"], e["cat"], e["title"]))
    for i, e in enumerate(events):
        e["id"] = f"e{i}"

    data = dict(
        geradoEm=dt.datetime.now().strftime("%Y-%m-%d %H:%M"),
        posicao="21/11/2026",
        fontes=dict(planilha=XLSX.name, pdf="calendario-marketing-hoteleiro-2027-v2.pdf"),
        regraPrazos=dict(planejar=75, divulgar=45,
                         texto="Reprotel recomenda iniciar o planejamento 75 dias antes e a divulgação 45 dias antes do período promocional."),
        events=events, campaigns=campaigns, months=months,
        fiqueDeOlho=PDF_FIQUE_DE_OLHO,
        continuo=dict(prioridade=continuo[1], resort=continuo[2], parque=continuo[3], canal=continuo[4],
                      indicador=continuo[5], responsavel=continuo[6], prazo=continuo[7]) if continuo else None,
        resumo=resumo, leitura=leitura, mercados=mercados, voosBase=voos_base, parque=parque,
    )
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text("/* Gerado por scripts/gerar_dados.py — não edite à mão. */\nwindow.PRATAGY = "
                   + json.dumps(data, ensure_ascii=False, default=str) + ";\n", encoding="utf-8")
    print(f"{len(events)} eventos, {len(campaigns)} campanhas -> {OUT}")


if __name__ == "__main__":
    build()
