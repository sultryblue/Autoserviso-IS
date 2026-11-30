# Automobilių serviso darbų ir užsakymų valdymo informacinė sistema

Vietinis mokomasis VISK prototipas. Klientas registruoja vizitus ir derina sąmatas, darbuotojai valdo diagnostiką, remontą, atsiskaitymą ir užsakymo užbaigimą. Mokėjimai ir pranešimai imituojami.

## Paleidimas

Reikalingas Python 3.9 arba naujesnis. Papildomų Python paketų serveriui nereikia. Išskleiskite archyvą, atverkite katalogą, kuriame yra `main.py`, ir vykdykite:

```cmd
python main.py
```

Windows aplinkoje galima naudoti ir `paleisti_windows.bat`. Naršyklėje atverkite http://127.0.0.1:8765. Terminalą palikite veikiantį; serverį sustabdykite Ctrl+C. Jei prievadas užimtas, vykdykite `python main.py --port 8766` ir atverkite http://127.0.0.1:8766.

## Demonstracinės paskyros

Visų paskyrų slaptažodis: `Demo2026!`.

| Prisijungimas | Vaidmuo |
|---|---|
| klientas | Klientas |
| vadybininkas | Vadybininkas |
| mechanikas | Mechanikas A |
| mechanikas2 | Mechanikas B |
| vadovas | Vadovas |

## Duomenys

`servisas.db` yra demonstracinė bazė su paruoštais užsakymais. Jos netrinkite: automatiškai sukurta nauja bazė turi mažiau pavyzdžių. Prieš rankinius bandymus sustabdykite serverį, nukopijuokite bazę į `demonstracija.db` ir paleiskite `python main.py --db demonstracija.db`.

Vizitų laikai skaičiuojami pagal Lietuvos laiko zoną. Jei sistemoje nėra IANA zonų duomenų, naudojamas pridėtas `timezone_data/Europe_Vilnius` failas.

## Testavimas

Testams reikalingas Python ir Node.js. Visą automatinį rinkinį du kartus paleidžia:

```cmd
python run_checks.py --runs 2
```

Testuota Windows 10 aplinkoje, naudojant Python 3.13.14 ir Node.js v22.16.0. Abu paleidimai sėkmingi:

| Patikrų grupė | Rezultatas per paleidimą |
|---|---:|
| HTTP ir DB | 457/457 |
| JavaScript sąsajos logika | 33/33 |
| Regresinės | 15/15 |
| Vizitų laiko | 10/10 |
| Iš viso | 515/515 |

Rezultatai: `test_runs/20261130T163849Z/summary.json`, `run1` ir `run2` pakatalogiai. Kontrolinės sumos pateiktos `release_manifest.json`. Testai naudoja laikinas DB; demonstracinė bazė nekeičiama. `testdata` kataloge yra ankstesnių DB schemų pavyzdžiai migracijų testams.

<<<<<<< HEAD
Rankinė sąsajos patikra aprašyta darbo dokumente.
=======
>>>>>>> 7eb45cc00d65e4fe4f4d19bc3b2587568e8a605e

## Apribojimai

Prototipas skirtas vietiniam demonstravimui. Tikri mokėjimai ir pranešimai nevykdomi. Realus HTTPS, našumas, atsarginių kopijų atkūrimo terminai ir išsamus sąsajos prieinamumas nepatvirtinti. Vizito perplanavimo bei atšaukimo pranešimai, pradėto darbo perleidimas ir automobilio grąžinimas nesukūrus sąmatos neįgyvendinti.
