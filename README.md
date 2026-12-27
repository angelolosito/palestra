# Palestra

App web personale: allenamento, pasti, peso e misure. HTML, CSS e JavaScript senza librerie, funziona anche offline.

**Nessun dato personale in questo repository.** I dati stanno solo nel browser del telefono; i backup vanno tenuti altrove, in un posto privato.

- `dati.js`: esercizi, schede, alimenti e piatti mensa
- `logica.js`: calorie, media del peso, progressione, scambio dati
- `app.js`, `style.css`: interfaccia
- `sw.js`: uso offline (cambia `V` a ogni aggiornamento)
- `SCAMBIO.md`: contratto dati con l'app Cucina

Prove: `node test/logica.test.js`

L'app non è un medico né un dietologo.
