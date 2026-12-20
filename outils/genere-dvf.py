#!/usr/bin/env python3
"""outils/genere-dvf.py — Produit src/data/dvf.js à partir de outils/ventes-dgfip.csv.
Seules les ventes de locaux professionnels seuls (type « local ») sont gardées.
Usage : python3 outils/genere-dvf.py   (à relancer après chaque mise à jour du fichier de ventes)"""
import csv, pathlib
racine = pathlib.Path(__file__).resolve().parent.parent
lignes = [x for x in csv.DictReader(open(racine / "outils/ventes-dgfip.csv", encoding="utf-8"), delimiter=";") if x["type"] == "local"]
zones = ["centre", "proche", "loin", "commune"]
corps = ",".join(f'[{x["annee"]},"{x["commune"]}",{zones.index(x["zone"])},{int(float(x["surface"]))},{int(float(x["prix"]))}]' for x in lignes)
(racine / "src/data/dvf.js").write_text(f'''/* src/data/dvf.js — FICHIER PRODUIT par outils/genere-dvf.py : ne pas modifier à la main.
   Ventes de locaux professionnels seuls (DGFiP, Demandes de valeurs foncières), Rennes et métropole.
   [année, code INSEE, zone (0 centre de Rennes à moins de 900 m, 1 Rennes proche, 2 Rennes loin, 3 autre commune), surface m², prix €] */
export const VENTES_DVF = [{corps}];
''', encoding="utf-8")
print(len(lignes), "ventes")
