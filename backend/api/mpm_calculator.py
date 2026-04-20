from collections import defaultdict

class MPMScheduler:
    def __init__(self, projet, taches, dependances):
        self.projet = projet
        self.taches = {t.nom: {'id': t.id, 'duree': t.duree, 'obj': t} for t in taches}
        self.predecesseurs = defaultdict(list)
        self.successeurs = defaultdict(list)
        
        for dep in dependances:
            source = dep.tache_source.nom
            cible = dep.tache_cible.nom
            self.predecesseurs[cible].append(source)
            self.successeurs[source].append(cible)
    
    def calculer(self):
        # Phase 1: Dates au plus tôt
        debut_plus_tot = {}
        fin_plus_tot = {}
        
        for nom in self.taches:
            if not self.predecesseurs[nom]:
                debut_plus_tot[nom] = 0
                fin_plus_tot[nom] = self.taches[nom]['duree']
        
        changed = True
        while changed:
            changed = False
            for nom in self.taches:
                if nom in debut_plus_tot:
                    continue
                preds = self.predecesseurs[nom]
                if all(p in fin_plus_tot for p in preds):
                    debut_plus_tot[nom] = max(fin_plus_tot[p] for p in preds)
                    fin_plus_tot[nom] = debut_plus_tot[nom] + self.taches[nom]['duree']
                    changed = True
        
        duree_totale = max(fin_plus_tot.values()) if fin_plus_tot else 0
        
        # Phase 2: Dates au plus tard
        debut_plus_tard = {}
        fin_plus_tard = {}
        
        for nom in self.taches:
            if not self.successeurs[nom]:
                fin_plus_tard[nom] = duree_totale
                debut_plus_tard[nom] = duree_totale - self.taches[nom]['duree']
        
        changed = True
        while changed:
            changed = False
            for nom in self.taches:
                if nom in fin_plus_tard:
                    continue
                succs = self.successeurs[nom]
                if all(s in debut_plus_tard for s in succs):
                    fin_plus_tard[nom] = min(debut_plus_tard[s] for s in succs)
                    debut_plus_tard[nom] = fin_plus_tard[nom] - self.taches[nom]['duree']
                    changed = True
        
        # Phase 3: Marges et chemin critique
        chemin_critique = []
        for nom in self.taches:
            marge = debut_plus_tard[nom] - debut_plus_tot[nom]
            if marge == 0:
                chemin_critique.append(nom)
        
        # Trier le chemin critique
        chemin_critique_trie = []
        if chemin_critique:
            premiers = [t for t in chemin_critique if not any(p in chemin_critique for p in self.predecesseurs[t])]
            courant = premiers[0] if premiers else None
            while courant:
                chemin_critique_trie.append(courant)
                suivants = [s for s in self.successeurs[courant] if s in chemin_critique]
                courant = suivants[0] if suivants else None
        
        # Mise à jour des objets
        for nom in self.taches:
            tache = self.taches[nom]['obj']
            tache.date_debut_plus_tot = debut_plus_tot.get(nom)
            tache.date_fin_plus_tot = fin_plus_tot.get(nom)
            tache.date_debut_plus_tard = debut_plus_tard.get(nom)
            tache.date_fin_plus_tard = fin_plus_tard.get(nom)
            tache.marge = debut_plus_tard.get(nom, 0) - debut_plus_tot.get(nom, 0) if nom in debut_plus_tot else None
            tache.est_critique = nom in chemin_critique
        
        return {
            'duree_totale': duree_totale,
            'chemin_critique': chemin_critique_trie,
            'debut_plus_tot': debut_plus_tot,
            'fin_plus_tot': fin_plus_tot,
            'debut_plus_tard': debut_plus_tard,
            'fin_plus_tard': fin_plus_tard
        }