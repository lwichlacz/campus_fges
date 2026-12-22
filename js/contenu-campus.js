/* Attend les contenus de WordPress avant de lancer le campus 3D : main.js importe ce module, et ne s'exécute qu'après lui.
   index.html le charge aussi en « async » : la demande part dès le début, pendant que le reste se télécharge.
   (La version liste, lue aussi par de vieux navigateurs, appelle chargerContenu() elle-même, sans await au premier niveau.) */
import { chargerContenu } from "./contenu.js?v=41ad44ac9b";
await chargerContenu();
