"""Mokėjimų imitacija: kortelės duomenys neįvedami, į internetą nesikreipiama, tikri pinigai nepervedami.

Šis failas apsimeta mokėjimų tiekėju (banku). Jis sukuria pasirašytą atsakymą
apie mokėjimo rezultatą, o main.process_payment_result tą atsakymą patikrina
ir pritaiko. Slaptas raktas sukuriamas paleidžiant programą ir naršyklei
niekada nesiunčiamas. Perkrovus serverį imitacija gali iš naujo pasirašyti
rezultatą mokėjimui, kuris jau išsaugotas duomenų bazėje.
"""
import hashlib
import hmac
import json
import secrets

# Slaptas raktas atsakymams pasirašyti. Kiekvieną kartą paleidus programą jis naujas.
_SECRET = secrets.token_bytes(32)
# Laukai, kurie turi būti tiekėjo atsakyme.
_FIELDS = {'operation_id', 'order_id', 'amount_cents', 'currency', 'status'}
# Galimi mokėjimo rezultatai.
STATUSES = ('Laukia', 'Sėkmingas', 'Nesėkmingas')

# Sugalvoja atsitiktinį mokėjimo operacijos numerį (kaip tai darytų tikras tiekėjas).
def new_operation():
    return 'mock_' + secrets.token_hex(16)

# Suskaičiuoja duomenų parašą. Jei kas nors pakeistų sumą ar būseną, parašas nebesutaptų.
def _signature(payload):
    # Duomenis visada užrašome vienodai (surikiuotus), kad tas pats turinys duotų tą patį parašą.
    encoded = json.dumps(payload, sort_keys=True, separators=(',', ':'), ensure_ascii=False).encode()
    return hmac.new(_SECRET, encoded, hashlib.sha256).hexdigest()

# Sukuria pasirašytą tiekėjo atsakymą pasirinktam mokėjimui.
def result(payment, status):
    if status not in STATUSES:
        raise ValueError('Nežinoma mokėjimo imitacijos būsena.')
    payload = {k: payment[k] for k in ('operation_id', 'order_id', 'amount_cents')}
    payload.update(currency='EUR', status=status)
    return {**payload, 'signature': _signature(payload)}

# Patikrina, ar atsakyme yra tik reikalingi laukai ir ar parašas teisingas.
def verified(message):
    if set(message) != _FIELDS | {'signature'} or not isinstance(message['signature'], str):
        return False
    payload = {k: message[k] for k in _FIELDS}
    return hmac.compare_digest(message['signature'], _signature(payload))
