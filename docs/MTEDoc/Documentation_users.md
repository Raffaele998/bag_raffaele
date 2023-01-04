## users.json doc

Il file users.json contiene le informazioni relative agli utenti della specifica istanza dell'mte.
Esso è un vettore di oggetti del tipo:
```json
{   "name": "meteo",
    "password": "meteo",
    "env":["primo","secondo"],
    "datasets": ["datasets1.json","datasets2.json"],
    "custom": ["custom1.json","custom2.json"],
    "plugins": ["plugins1.json", "plugins2.json"]
}
```

In cui:
* **name** è la username dell&apos;utente;
* **password** è la password;
* **env** è un vettore i cui elemente sono i nomi degli _ambienti_ (tripletta _datasets_, _custom_ e _plugins_), associata all&apos;utente;
* **datasets** è un vettore di _datasets.json_;
* **custom** è un vettore di _custom.json_;
* **plugins** è un vettore di _plugins.json_ (opzionale).

La lunghezza degli utlimi 4 elementi (vettori), deve essere la stessa e gli elementi avranno una corrispondenza per indice:
la tripletta del primo elemento del vettore **datasets**, del vettore **custom** e del vettore **plugins** costituiranno la tripletta corrispondente al primo elemento del vettore **env**. Nell&apos;esempio: l&apos;_ambiente_ denominato _primo_ avr&agrave; la tripeletta "datasets1.json", "cusom1.json" e "plugins1.json".

Se l&apos;utente ha una sola tripletta di _datasets.json_, _custom.json_ e _plugins.json_; **env** pu&ograve; essere omesso e **datasets**, **custom** e **plugins** saranno stringhe (l'unico elemento che costituirebbe il vettore).
**Esempio**
```json
{   "name": "meteo",
    "password": "meteo",
    "datasets": "datasets1.json",
    "custom": "custom1.json",
    "plugins": "plugins1.json"
}
```