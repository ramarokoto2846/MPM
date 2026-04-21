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
        
        # Trouver les tâches sans prédécesseurs (démarrage)
        taches_sans_pred = [nom for nom in self.taches if not self.predecesseurs[nom]]
        
        # Initialiser pour toutes les tâches sans prédécesseur
        for nom in self.taches:
            if not self.predecesseurs[nom]:
                debut_plus_tot[nom] = 0
                fin_plus_tot[nom] = self.taches[nom]['duree']
        
        # Parcours topologique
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
        
        # Trouver les tâches sans successeurs (fin)
        taches_sans_succ = [nom for nom in self.taches if not self.successeurs[nom]]
        
        for nom in taches_sans_succ:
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
        
        # Phase 3: Marges et chemin critique pour les tâches normales
        chemin_critique_taches = []
        for nom in self.taches:
            if nom in debut_plus_tard and nom in debut_plus_tot:
                marge = debut_plus_tard[nom] - debut_plus_tot[nom]
                if marge == 0:
                    chemin_critique_taches.append(nom)
        
        # Trier les tâches critiques par date de début
        chemin_critique_taches.sort(key=lambda x: debut_plus_tot.get(x, 0))
        
        # ===== DÉB ET FIN SONT TOUJOURS CRITIQUES =====
        debut_est_critique = True
        fin_est_critique = True
        
        # Construire le chemin critique complet avec Déb et Fin
        chemin_critique_complet = ['Déb']
        chemin_critique_complet.extend(chemin_critique_taches)
        chemin_critique_complet.append('Fin')
        
        # Ajouter Déb et Fin aux dictionnaires
        debut_plus_tot['Déb'] = 0
        fin_plus_tot['Déb'] = 0
        debut_plus_tard['Déb'] = 0
        fin_plus_tard['Déb'] = 0
        
        debut_plus_tot['Fin'] = duree_totale
        fin_plus_tot['Fin'] = duree_totale
        debut_plus_tard['Fin'] = duree_totale
        fin_plus_tard['Fin'] = duree_totale
        
        # Mise à jour des objets
        for nom, tache in self.taches.items():
            tache['obj'].date_debut_plus_tot = debut_plus_tot.get(nom)
            tache['obj'].date_fin_plus_tot = fin_plus_tot.get(nom)
            tache['obj'].date_debut_plus_tard = debut_plus_tard.get(nom)
            tache['obj'].date_fin_plus_tard = fin_plus_tard.get(nom)
            tache['obj'].marge = debut_plus_tard.get(nom, 0) - debut_plus_tot.get(nom, 0) if nom in debut_plus_tot else None
            tache['obj'].est_critique = nom in chemin_critique_taches
        
        return {
            'duree_totale': duree_totale,
            'chemin_critique': chemin_critique_complet,
            'chemin_critique_taches': chemin_critique_taches,
            'debut_plus_tot': debut_plus_tot,
            'fin_plus_tot': fin_plus_tot,
            'debut_plus_tard': debut_plus_tard,
            'fin_plus_tard': fin_plus_tard,
            'taches_sans_pred': taches_sans_pred,
            'taches_sans_succ': taches_sans_succ,
            'debut_est_critique': debut_est_critique,
            'fin_est_critique': fin_est_critique
        }