-- Nombre de foreuses d'un repère estimé à l'œil entre deux nombres qui se suivent (« 2-3 ») : drills garde le plus
-- petit, drillsMax le plus grand (drills + 1). Vide pour un nombre sûr : aucun repère existant ne change.
ALTER TABLE "Waypoint" ADD COLUMN "drillsMax" INTEGER;
