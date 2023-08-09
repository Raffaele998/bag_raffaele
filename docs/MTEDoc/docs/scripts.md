## Introduzione

Questa directory contiene gli script (bash), per inizializzare o aggiornare un'istanza MTE su un server.

## Cosa fare

Clonare il repository bit bucker dell'MTE (Bag2):

```bash
git clone https://luigimarotta@bitbucket.org/ariespace/bag2.git
```

## Inizializzare un MTE (mteinit.sh)

```bash
./mteinit.sh /path/to/the/new/mte /path/to/the/local/repository/bag2
```

mteinit.sh deve avere i permessi per essere eseguito

```bash
chmod +x mteinit.sh
```

## Aggiornare un MTE (mteupdate.sh)

Innanzitutto aggiornare il repository bag2: nella directory del repository digitare:

```bash
git pull
```

Quindi nella directory di mteupdate.sh digitare:

```bash
./mteupdate.sh /path/to/the/mte/to/update /path/to/the/local/repository/bag2
```

Oppure, se c&apos;&egrave; pi&ugrave; di un&apos;istanza di MTE nella stessa directory creare un file chiamato **mtes.txt** che contenga, per ogni riga, il nome della dirctory MTE e quindi digitare:

```bash
./mteupdate.sh -a /path/to/the/mtes/directory /path/to/the/local/repository/bag2
```

Anche mteupdate.sh deve avere i permessi per essere eseguito.

```bash
chmod +x mteupdate.sh
```


