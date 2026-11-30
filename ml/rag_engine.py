"""
Lightweight Grounded Agricultural RAG Retriever for Khetora AI.
Indexes verified ICAR / SAU / KVK / Ministry of Agriculture knowledge chunks
and the 45+ crop catalog using TF-IDF (word + character n-grams) so queries in
English, transliterated Indian terms, or plant names retrieve authoritative context.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

ROOT_DIR = Path(__file__).resolve().parent.parent
KNOWLEDGE_PATH = ROOT_DIR / "server" / "data" / "knowledge_corpus.json"
CROPS_PATH = ROOT_DIR / "server" / "data" / "crops_catalog.json"


class RagEngine:
    def __init__(self) -> None:
        self.docs: list[dict[str, Any]] = []
        self.word_vec: TfidfVectorizer | None = None
        self.char_vec: TfidfVectorizer | None = None
        self.word_matrix = None
        self.char_matrix = None
        self.reload()

    def reload(self) -> None:
        docs: list[dict[str, Any]] = []
        if KNOWLEDGE_PATH.exists():
            docs.extend(json.loads(KNOWLEDGE_PATH.read_text(encoding="utf-8")))
        if CROPS_PATH.exists():
            for c in json.loads(CROPS_PATH.read_text(encoding="utf-8")):
                docs.append({
                    "id": f"crop-{c['id']}",
                    "title": f"{c['name']} ({c['botanicalName']}) — Cultivation & Care",
                    "category": c["category"],
                    "keywords": [c["name"], c["botanicalName"], c["category"], *c.get("seasons", []), *c.get("commonDiseases", []), *c.get("commonPests", [])],
                    "content": (
                        f"Seasons: {', '.join(c.get('seasons', []))}. Duration: {c.get('durationDays')} days. "
                        f"Soils: {', '.join(c.get('suitableSoils', []))}. Temp: {c.get('optimalTempC')}°C. pH: {c.get('phRange')}. "
                        f"Water: {c.get('waterNeed')}. Fertiliser: {c.get('fertiliserGuidance')} "
                        f"Common diseases: {', '.join(c.get('commonDiseases', []))}. Common pests: {', '.join(c.get('commonPests', []))}. "
                        f"Harvest: {c.get('harvestIndicators')}"
                    ),
                    "source_name": c.get("source", {}).get("name", "ICAR"),
                    "source_url": c.get("source", {}).get("url", "https://icar.org.in"),
                })
        self.docs = docs
        if not self.docs:
            return
        corpus = [
            f"{d.get('title', '')} {d.get('category', '')} {' '.join(d.get('keywords', []))} {d.get('content', '')}"
            for d in self.docs
        ]
        self.word_vec = TfidfVectorizer(ngram_range=(1, 2), lowercase=True)
        self.char_vec = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), lowercase=True)
        self.word_matrix = self.word_vec.fit_transform(corpus)
        self.char_matrix = self.char_vec.fit_transform(corpus)

    _INDIC_TERM_HINTS = (
        ("टमाटर", "tomato"), ("पत्ते", "leaf leaves"), ("पत्ती", "leaf"), ("पत्तियां", "leaves"),
        ("पीले", "yellow yellowing"), ("पीला", "yellow yellowing"), ("पिवळी", "yellow yellowing"),
        ("पाने", "leaf leaves"), ("सिंचाई", "irrigation water"), ("पानी", "water irrigation"),
        ("पाणी", "water irrigation"), ("गेहूं", "wheat"), ("गहू", "wheat"),
        ("धान", "rice paddy"), ("चावल", "rice"), ("भात", "rice paddy"),
        ("मक्का", "maize"), ("कपास", "cotton"), ("कापूस", "cotton"),
        ("मिर्च", "chilli"), ("मिरची", "chilli"), ("बैंगन", "brinjal"), ("वांगी", "brinjal"),
        ("आलू", "potato"), ("बटाटा", "potato"), ("प्याज", "onion"), ("कांदा", "onion"),
        ("गन्ना", "sugarcane"), ("ऊस", "sugarcane"), ("सोयाबीन", "soybean"),
        ("मूंगफली", "groundnut"), ("शेंगदाणा", "groundnut"), ("चना", "gram chickpea"),
        ("खाद", "fertilizer urea"), ("उर्वरक", "fertilizer"), ("खत", "fertilizer"),
        ("कीट", "pest insect"), ("कीड़ा", "pest insect"), ("इल्ली", "pest caterpillar"),
        ("रोग", "disease blight"), ("बीमारी", "disease"), ("मिट्टी", "soil"),
        ("जमीन", "soil"), ("माती", "soil"), ("बारिश", "rain rainfall"),
        ("बरसात", "rain rainfall"), ("पाऊस", "rain rainfall"), ("योजना", "scheme subsidy pm-kisan"),
        ("सब्सिडी", "subsidy scheme"), ("गुलाब", "rose"), ("आम", "mango"), ("आंबा", "mango"),
        ("केला", "banana"), ("बीज", "seed"), ("बुवाई", "sowing"), ("कटाई", "harvest"),
        ("ટમેટા", "tomato"), ("ટમેટાં", "tomato"), ("પાન", "leaf leaves"), ("પાંદડા", "leaves"),
        ("પીળા", "yellow yellowing"), ("પિયત", "irrigation water"), ("પાણી", "water irrigation"),
        ("ઘઉં", "wheat"), ("ડાંગર", "rice paddy"), ("કપાસ", "cotton"), ("મગફળી", "groundnut"),
        ("મરચા", "chilli"), ("મરચાં", "chilli"), ("રીંગણ", "brinjal"), ("બટાકા", "potato"),
        ("ડુંગળી", "onion"), ("શેરડી", "sugarcane"), ("ખાતર", "fertilizer urea"),
        ("જીવાત", "pest insect"), ("ઇયળ", "pest insect"), ("રોગ", "disease blight"),
        ("જમીન", "soil"), ("માટી", "soil"), ("વરસાદ", "rain rainfall"),
        ("યોજના", "scheme subsidy pm-kisan"), ("કેરી", "mango"), ("ગુલાબ", "rose"),
        ("ಟೊಮೆಟೊ", "tomato"), ("ಎಲೆ", "leaf leaves"), ("ಹಳದಿ", "yellow yellowing"),
        ("ನೀರಾವರಿ", "irrigation water"), ("ನೀರು", "water irrigation"), ("ಗೋಧಿ", "wheat"),
        ("ಭತ್ತ", "rice paddy"), ("ಹತ್ತಿ", "cotton"), ("ಮೆಣಸಿನಕಾಯಿ", "chilli"),
        ("ಬದನೆಕಾಯಿ", "brinjal"), ("ರಸಗೊಬ್ಬರ", "fertilizer urea"), ("ಗೊಬ್ಬರ", "fertilizer"),
        ("ಕೀಟ", "pest insect"), ("ರೋಗ", "disease"), ("ಮಣ್ಣು", "soil"), ("ಮಳೆ", "rain rainfall"),
        ("ಯೋಜನೆ", "scheme subsidy"),
        ("தக்காளி", "tomato"), ("இலை", "leaf leaves"), ("மஞ்சள்", "yellow yellowing"),
        ("நீர்ப்பாசனம்", "irrigation water"), ("தண்ணீர்", "water irrigation"), ("கோதுமை", "wheat"),
        ("நெல்", "rice paddy"), ("பருத்தி", "cotton"), ("மிளகாய்", "chilli"),
        ("கத்திரிக்காய்", "brinjal"), ("உரம்", "fertilizer urea"), ("பூச்சி", "pest insect"),
        ("நோய்", "disease"), ("மண்", "soil"), ("மழை", "rain rainfall"), ("திட்டம்", "scheme subsidy"),
        ("టమోటా", "tomato"), ("ఆకు", "leaf leaves"), ("ఆకులు", "leaves"),
        ("పసుపు", "yellow yellowing"), ("నీటిపారుదల", "irrigation water"), ("నీరు", "water irrigation"),
        ("గోధుమ", "wheat"), ("వరి", "rice paddy"), ("పత్తి", "cotton"), ("మిరప", "chilli"),
        ("వంకాయ", "brinjal"), ("ఎరువు", "fertilizer urea"), ("పురుగు", "pest insect"),
        ("తెగులు", "disease"), ("నేల", "soil"), ("వర్షం", "rain rainfall"), ("పథకం", "scheme subsidy"),
        ("টমেটো", "tomato"), ("পাতা", "leaf leaves"), ("হলুদ", "yellow yellowing"),
        ("সেচ", "irrigation water"), ("জল", "water irrigation"), ("গম", "wheat"),
        ("ধান", "rice paddy"), ("তুলা", "cotton"), ("লঙ্কা", "chilli"), ("মরিচ", "chilli"),
        ("বেগুন", "brinjal"), ("সার", "fertilizer urea"), ("পোকা", "pest insect"),
        ("রোগ", "disease"), ("মাটি", "soil"), ("বৃষ্টি", "rain rainfall"), ("প্রকল্প", "scheme subsidy"),
        ("തക്കാളി", "tomato"), ("ഇല", "leaf leaves"), ("മഞ്ഞ", "yellow yellowing"),
        ("ജലസേചനം", "irrigation water"), ("വെള്ളം", "water irrigation"), ("ഗോതമ്പ്", "wheat"),
        ("നെല്ല്", "rice paddy"), ("പരുത്തി", "cotton"), ("മുളക്", "chilli"),
        ("വഴുതന", "brinjal"), ("വളം", "fertilizer urea"), ("കീടം", "pest insect"),
        ("രോഗം", "disease"), ("മണ്ണ്", "soil"), ("മഴ", "rain rainfall"), ("പദ്ധതി", "scheme subsidy"),
        ("ਟਮਾਟਰ", "tomato"), ("ਪੱਤੇ", "leaf leaves"), ("ਪੱਤਾ", "leaf"),
        ("ਪੀਲੇ", "yellow yellowing"), ("ਪੀਲਾ", "yellow yellowing"), ("ਸਿੰਚਾਈ", "irrigation water"),
        ("ਪਾਣੀ", "water irrigation"), ("ਕਣਕ", "wheat"), ("ਝੋਨਾ", "rice paddy"),
        ("ਨਰਮਾ", "cotton"), ("ਕਪਾਹ", "cotton"), ("ਮਿਰਚ", "chilli"), ("ਬੈਂਗਣ", "brinjal"),
        ("ਖਾਦ", "fertilizer urea"), ("ਕੀੜੇ", "pest insect"), ("ਰੋਗ", "disease"),
        ("ਮਿੱਟੀ", "soil"), ("ਮੀਂਹ", "rain rainfall"), ("ਯੋਜਨਾ", "scheme subsidy"),
        ("ટપક", "drip sprinkler irrigation pmksy"), ("ફુવારા", "sprinkler drip irrigation pmksy"),
        ("ડ્રીપ", "drip irrigation pmksy"), ("સિંચાઈ", "irrigation water"), ("સબસિડી", "subsidy scheme"),
        ("પાવર", "irrigation"), ("બિયારણ", "seed sowing germination"), ("લણણી", "harvest storage"),
        ("ठंड", "frost cold"), ("पाला", "frost cold"), ("गर्मी", "heatwave"), ("लू", "heatwave"),
        ("बीजाई", "seed sowing germination"), ("टपक", "drip sprinkler irrigation pmksy"),
        ("ड्रिप", "drip sprinkler irrigation pmksy"), ("ક્રેડિટ", "kcc loan credit"),
        ("બટાકા", "potato blight"), ("कांदे", "onion thrips"), ("कांदा", "onion thrips"),
        ("प्याज", "onion thrips"), ("आलू", "potato blight"), ("कपास", "cotton bollworm")
    )

    def _expand_indic_query(self, query: str) -> tuple[str, str]:
        raw = (query or "").strip()
        if not raw:
            return "", ""
        extras: list[str] = []
        seen: set[str] = set()
        for native_term, eng_hint in self._INDIC_TERM_HINTS:
            if native_term in raw:
                for token in eng_hint.split():
                    if token not in seen:
                        seen.add(token)
                        extras.append(token)
        extras_str = " ".join(extras)
        return (f"{raw} {extras_str}" if extras_str else raw), extras_str

    def retrieve(self, query: str, top_k: int = 4) -> list[dict[str, Any]]:
        if not self.docs or self.word_vec is None or self.char_vec is None:
            return []
        q, extras_str = self._expand_indic_query(query)
        if not q:
            return []
        w_sim = cosine_similarity(self.word_vec.transform([q]), self.word_matrix)[0]
        c_sim = cosine_similarity(self.char_vec.transform([q]), self.char_matrix)[0]
        scores = 0.65 * w_sim + 0.35 * c_sim
        if extras_str:
            ew_sim = cosine_similarity(self.word_vec.transform([extras_str]), self.word_matrix)[0]
            ec_sim = cosine_similarity(self.char_vec.transform([extras_str]), self.char_matrix)[0]
            scores = np.maximum(scores, 0.95 * (0.65 * ew_sim + 0.35 * ec_sim))
        top_idx = np.argsort(scores)[::-1][:top_k]
        results = []
        for idx in top_idx:
            score = float(scores[int(idx)])
            if score < 0.04:
                continue
            doc = self.docs[int(idx)]
            results.append({
                "id": doc.get("id"),
                "title": doc.get("title"),
                "category": doc.get("category"),
                "content": doc.get("content"),
                "source_name": doc.get("source_name"),
                "source_url": doc.get("source_url"),
                "score": round(score, 4),
            })
        return results
