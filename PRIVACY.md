# Politique de confidentialité de Comment Me

_Dernière mise à jour : 1er janvier 2027_

Comment Me est une extension open source. Elle ne possède **aucun serveur** et ne collecte **aucune donnée** pour son auteur.

## Données traitées

| Donnée | Où elle reste | Quand elle sort de ton ordinateur |
|---|---|---|
| Clé API, réglages, exemples de style | `storage.local` du navigateur | Jamais. La clé est envoyée seulement au fournisseur d'IA que tu as choisi, pour s'authentifier. |
| Texte et images d'une publication | Mémoire de la page | Seulement quand tu demandes une proposition, ou quand tu cliques dans une zone de commentaire si tu as activé l'option « Préparer à l'avance » (désactivée par défaut). Ils sont alors envoyés au fournisseur d'IA que tu as choisi. |
| Commentaires que tu publies (si « Apprendre de mes commentaires » est activé) | `storage.local` (40 au maximum) | Ils sont inclus dans les demandes envoyées à ton fournisseur d'IA. Tu peux les effacer dans les réglages. |

Le bouton « Voir les modèles disponibles » des réglages interroge le fournisseur choisi avec ta clé, sans aucun autre contenu. « Effacer toutes mes données » supprime tout ce que l'extension a enregistré.

## Tiers

Les seuls tiers sont les fournisseurs d'IA que **tu** configures (Google, Groq, OpenRouter, Mistral, OpenAI, Anthropic, ou un serveur local comme Ollama). Leur propre politique de confidentialité s'applique. Sur certaines offres gratuites, ils peuvent utiliser les requêtes pour améliorer leurs modèles.

## Aucune action automatique

L'extension ne publie, n'aime et n'envoie jamais rien en ton nom. C'est toujours toi qui cliques sur « Publier ».

## Contact

https://github.com/rogerfarolix/comment-me/issues
