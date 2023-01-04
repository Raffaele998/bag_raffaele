## projectinfo.json doc
Il projectinfo.json contiene le informazioni necessarie alla schermata di login.

Questo file &egrave; introdotto dalla versione 2.10.0. Nelle versioni precedenti tali informazioni venivano recuperate da un custom.json considerato di default per l&apos;istanza dell&apos;MTE.

Il projectinfo.json &egrave; del tipo:
```json
{
    "layout":{
        "title":"MTE Test"
    },
    "user":{
        "resetPassword":false
    },
    "footer":{
        "left":[
            "<a href='http://ariespace.com' target='_blank'><img src='resources/logos/logo_aries.jpg' height='110px'></a>"
        ],
        "right":[]
    }
}
```
in cui:
* **layout.title** &egrave; il testo che compare come titolo del form di login;
* **user.resetPassord** abilita o meno la procedure di reset della password (in fase di sviluppo);
* **footer** definisce cosa compare in basso a **sinistra** ed a **destra** della pagina di login ed i suoi due elementi sono vettori di frammenti di _HTML_. 
Tale struttura &egrave; stata ereditata dai vecchi _custom.json_.