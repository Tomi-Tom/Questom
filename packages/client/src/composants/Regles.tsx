import { Bouton } from './Bouton.js';
import { Feuillet } from './Feuillet.js';

export function Regles({ surFermer }: { surFermer: () => void }) {
  return (
    <Feuillet titre="Comment on joue" surFermer={surFermer} pied={<Bouton onClick={surFermer}>Compris</Bouton>}>
      <div className="regles">
        <p>
          Tout le monde répond à la même question, sauf une personne, qui en a reçu une autre, presque pareille. <strong>Elle ne le sait pas.</strong>
        </p>
        <ol>
          <li>
            <strong>On répond.</strong> Chacun lit sa question et écrit sa réponse en secret.
          </li>
          <li>
            <strong>On compare.</strong> Toutes les réponses s’affichent, avec les prénoms. Puis la vraie question. L’imposteur comprend à cet instant, et doit inventer une bonne raison d’avoir répondu ça.
          </li>
          <li>
            <strong>On tamponne.</strong> Chacun désigne le dossier qui lui paraît louche, et les deux formulaires sont posés l’un sur l’autre.
          </li>
        </ol>
        <h3>Les points</h3>
        <ul>
          <li>1 point si tu as tamponné l’imposteur.</li>
          <li>1 point de plus pour toute la table si le vote est juste.</li>
          <li>3 points pour l’imposteur qui passe inaperçu.</li>
        </ul>
        <h3>À savoir</h3>
        <ul>
          <li>Ta réponse te semble bizarre une fois la question affichée ? C’est peut-être toi. Garde ton calme.</li>
          <li>Avec un nombre surprise d’imposteurs, un tampon de travers retire 1 point.</li>
          <li>La question ne vous plaît pas ? On peut la passer, dans le menu.</li>
          <li>On joue de 3 à 12, sur un seul appareil ou chacun le sien.</li>
        </ul>
      </div>
    </Feuillet>
  );
}
