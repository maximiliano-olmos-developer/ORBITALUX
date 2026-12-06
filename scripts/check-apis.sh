#!/usr/bin/env bash
# Comprueba contra los servicios REALES lo que el código solo asumía por documentación.
# Uso: bash scripts/check-apis.sh
set -u
UA="OrbitalIntelligence-check/0.1 (https://github.com/maximiliano-olmos-developer/ORVITALUX)"
echo "== 1) NASA NTRS: búsqueda 'Kepler' =="
curl -sS -m 30 -X POST https://ntrs.nasa.gov/api/citations/search \
  -H 'Content-Type: application/json' -H "User-Agent: $UA" \
  -d '{"q":"Kepler","page":{"size":2,"from":0}}' -o /tmp/ntrs.json -w "HTTP %{http_code}\n"
node -e '
const j=JSON.parse(require("fs").readFileSync("/tmp/ntrs.json","utf8"));
console.log("claves:",Object.keys(j).join(", "));
console.log("total:",j.stats?.total ?? "(no hay stats.total)");
const r=(j.results||[])[0]; console.log("primer resultado:",r?{id:r.id,title:r.title,publications:r.publications?.[0]?.publicationDate,authorAffiliations:!!r.authorAffiliations}:"(sin resultados)");
' || echo "FALLO: la respuesta no es JSON válido"
echo; echo "== 2) Wikidata: etiquetas de las clases y de la propiedad que usa Mission Explorer =="
Q='SELECT ?id ?label WHERE { VALUES ?id { wd:Q2133344 wd:Q26529 wd:Q148578 wd:Q752783 wd:P1444 } ?id rdfs:label ?label FILTER(lang(?label)="en") }'
curl -sS -m 40 -G https://query.wikidata.org/sparql --data-urlencode "query=$Q" -d format=json \
  -H "User-Agent: $UA" -H 'Accept: application/sparql-results+json' -o /tmp/wd.json -w "HTTP %{http_code}\n"
node -e '
const j=JSON.parse(require("fs").readFileSync("/tmp/wd.json","utf8"));
for(const b of j.results.bindings) console.log(b.id.value.split("/").pop().padEnd(10),b.label.value);
' || echo "FALLO: la respuesta no es JSON válido"
echo; echo "Esperado: Q2133344 = space mission, Q26529 = space probe, Q148578 = space telescope, Q752783 = human spaceflight, P1444 = destination point."
echo "Si alguna etiqueta no coincide, copia esta salida y pásamela: hay que corregir missions.ts."
