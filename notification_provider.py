"""SMS ir el. laiškų siuntimo imitacija. Į internetą nesikreipiama, tikros žinutės nesiunčiamos.

Kiekvienas pranešimas turi pastovų raktą, todėl ta pati žinutė antrą kartą
„neišsiunčiama“ (taip elgiasi ir tikri tiekėjai). Režimai skirti tik
demonstravimui: perkrovus serverį vėl nustatomas sėkmingas siuntimas.
"""
import hashlib
import json
import threading

# Užraktas, kad kelios gijos vienu metu nekeistų tų pačių kintamųjų.
_LOCK = threading.Lock()
# Dabartinis režimas: success (pavyksta), failure (klaida) arba timeout (tiekėjas neatsako).
_MODE = 'success'
# Jau priimti pranešimai: raktas -> (turinio kontrolinė suma, tiekėjo suteiktas numeris).
_ACCEPTED = {}
MODES = ('success', 'failure', 'timeout')

# Pakeičia imitacijos režimą (tai daro vadovas per sąsają).
def configure(mode):
    global _MODE
    if mode not in MODES:
        raise ValueError('Nežinomas pranešimų imitacijos režimas.')
    with _LOCK: _MODE = mode

# Grąžina dabartinį režimą.
def mode():
    with _LOCK: return _MODE

# „Išsiunčia“ pranešimą. Iš tikrųjų tik grąžina rezultatą pagal pasirinktą režimą.
def send(*, request_key, channel, recipient, content):
    # Turinio kontrolinė suma. Pagal ją matome, ar su tuo pačiu raktu siunčiamas tas pats turinys.
    fingerprint=hashlib.sha256(json.dumps([channel,recipient,content],ensure_ascii=False).encode()).hexdigest()
    with _LOCK:
        previous=_ACCEPTED.get(request_key)
        # Toks raktas jau buvo. Jei turinys tas pats, grąžiname ankstesnį rezultatą.
        # Jei turinys kitoks, tai klaida.
        if previous:
            if previous[0]!=fingerprint:
                return {'result':'Siuntimo klaida','provider_id':None,'error_code':'MOCK_KEY_CONFLICT'}
            return {'result':'Perduotas tiekėjui','provider_id':previous[1],'error_code':''}
        # Toliau elgiamės pagal režimą: laiko viršijimas, klaida arba sėkmė.
        if _MODE=='timeout': raise TimeoutError('Imituojamas laiko viršijimas.')
        if _MODE=='failure':
            return {'result':'Siuntimo klaida','provider_id':None,'error_code':'MOCK_UNAVAILABLE'}
        # Sėkmės atveju sugeneruojamas tiekėjo identifikatorius ir išsaugomas pranešimas.
        provider_id='mock_msg_'+hashlib.sha256(request_key.encode()).hexdigest()[:24]
        _ACCEPTED[request_key]=(fingerprint,provider_id)
        return {'result':'Perduotas tiekėjui','provider_id':provider_id,'error_code':''}
